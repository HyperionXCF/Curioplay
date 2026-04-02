import { NextRequest, NextResponse } from 'next/server';
import { getUserByEmail, getLatestSession, createSession, updateSessionLevel, getHistory, getInterests, createHistory, getLatestHistoryByQuestion } from '@/lib/db';
import { decodeAccessToken } from '@/lib/auth';
import { 
  generateSocraticResponse, 
  evaluateStudentAnswer, 
  extractTopic,
  calculateXpForAnswer,
  determineNextLevel
} from '@/lib/ai';
import { getUserStats, updateInterestAfterAnswer, checkAndUpdateStreak } from '@/lib/topicRanking';

export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization');
    const token = authHeader?.replace('Bearer ', '');

    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const email = await decodeAccessToken(token);
    if (!email) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    const user = await getUserByEmail(email);
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const body = await request.json();
    const { userInput, socraticQuestion, studentAnswer, topic: existingTopic, previousQuestions } = body;

    if (!userInput || typeof userInput !== 'string' || userInput.trim().length === 0) {
      return NextResponse.json({ error: 'Please enter a question or message' }, { status: 400 });
    }

    const trimmedInput = userInput.trim();

    // Check if this is an answer submission (follow-up to Socratic question)
    if (socraticQuestion && studentAnswer !== undefined) {
      console.log('Step 1: Starting answer submission');
      
      let evaluation;
      try {
        evaluation = await evaluateStudentAnswer(
          socraticQuestion,
          studentAnswer,
          existingTopic || 'General',
          user.age,
          user.name,
          previousQuestions || []
        );
        console.log('Step 2: Evaluation complete:', evaluation);
      } catch (evalError) {
        console.error('AI evaluation failed:', evalError);
        return NextResponse.json({ error: 'AI evaluation failed: ' + (evalError instanceof Error ? evalError.message : 'Unknown error') }, { status: 500 });
      }

      const xpEarned = calculateXpForAnswer(evaluation.score, 1);
      console.log('Step 3: XP calculated:', xpEarned);
      
      let currentSession;
      try {
        currentSession = await getLatestSession(user.id, existingTopic || 'General');
        console.log('Step 4: Session found:', currentSession);
      } catch (sessionError) {
        console.error('Session lookup failed:', sessionError);
        return NextResponse.json({ error: 'Database error: session lookup failed' }, { status: 500 });
      }
      
      let currentLevel = 1;
      
      if (currentSession) {
        currentLevel = currentSession.current_level;
      } else {
        try {
          currentSession = await createSession(user.id, existingTopic || 'General', 1);
          console.log('Step 5: Created new session');
        } catch (createError) {
          console.error('Session creation failed:', createError);
          return NextResponse.json({ error: 'Database error: session creation failed' }, { status: 500 });
        }
      }
      
      const nextLevel = determineNextLevel(currentLevel, evaluation.score);

      // Update interest with comprehension
      try {
        await updateInterestAfterAnswer(
          user.id,
          existingTopic || 'General',
          evaluation.score,
          xpEarned
        );
        console.log('Step 6: Interest updated');
      } catch (interestError) {
        console.error('Interest update failed:', interestError);
        return NextResponse.json({ error: 'Database error: interest update failed' }, { status: 500 });
      }

      try {
        if (currentSession) {
          await updateSessionLevel(currentSession.id, nextLevel);
        }
      } catch (levelError) {
        console.error('Level update failed:', levelError);
      }

      try {
        await checkAndUpdateStreak(user.id);
        console.log('Step 7: Streak checked');
      } catch (streakError) {
        console.error('Streak check failed:', streakError);
      }

      let stats;
      try {
        stats = await getUserStats(user.id);
        console.log('Step 8: Stats retrieved');
      } catch (statsError) {
        console.error('Stats failed:', statsError);
        stats = { xp: 0, streak: 0 };
      }

      return NextResponse.json({
        evaluation,
        xpEarned,
        nextLevel,
        stats,
      });
    }

    // New question flow - initial query
    const topic = existingTopic || await extractTopic(trimmedInput);

    let currentSession;
    try {
      currentSession = await getLatestSession(user.id, topic);
    } catch (err) {
      console.error('Failed to get session:', err);
      currentSession = null;
    }
    let currentLevel = 1;
    
    if (currentSession) {
      currentLevel = currentSession.current_level;
    } else {
      try {
        currentSession = await createSession(user.id, topic, 1);
      } catch (err) {
        console.error('Failed to create session:', err);
      }
    }

    let userHistory: any[] = [];
    let userInterests: any[] = [];
    try {
      userHistory = await getHistory(user.id, 10);
    } catch (err) {
      console.error('Failed to get history:', err);
    }
    try {
      userInterests = await getInterests(user.id);
    } catch (err) {
      console.error('Failed to get interests:', err);
    }

    const response = await generateSocraticResponse(trimmedInput, {
      name: user.name,
      age: user.age,
      topic,
      currentLevel,
      history: userHistory.map(h => ({
        topic: h.topic,
        userQuestion: h.user_question,
        aiAnswer: h.ai_answer,
        studentAnswer: h.student_answer || undefined,
        comprehensionScore: h.comprehension_score || undefined,
      })),
      interests: userInterests.map(i => ({
        topic: i.topic,
        score: i.score,
        averageComprehension: i.average_comprehension,
      })),
    });

    // Save to history with first follow-up question
    try {
      await createHistory(
        user.id,
        topic,
        trimmedInput,
        response.aiAnswer,
        response.followUpQuestions[0] || ''
      );
    } catch (err) {
      console.error('Failed to save history:', err);
    }

    try {
      await checkAndUpdateStreak(user.id);
    } catch (err) {
      console.error('Failed to update streak:', err);
    }

    return NextResponse.json({
      topic,
      aiAnswer: response.aiAnswer,
      followUpQuestions: response.followUpQuestions,
      hint: response.hint,
      currentLevel,
      relatedTopics: response.relatedTopics || [],
      foundationalTopics: response.foundationalTopics || [],
      isGeneralConversation: response.isGeneralConversation || false,
    });

  } catch (error) {
    console.error('Learning error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to process request' },
      { status: 500 }
    );
  }
}
