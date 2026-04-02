import { NextRequest, NextResponse } from 'next/server';
import { getUserByEmail, getLatestSession, createSession, updateSessionLevel, getInterests } from '@/lib/db';
import { decodeAccessToken } from '@/lib/auth';
import { generateText } from 'ai';
import { groq } from '@ai-sdk/groq';
import { getUserStats, updateInterestAfterAnswer, checkAndUpdateStreak } from '@/lib/topicRanking';

const GROQ_MODEL = 'llama-3.3-70b-versatile';

function parseJsonResponse(text: string): any {
  try {
    // Try to match object first (with curly braces), then array
    const objectMatch = text.match(/\{[\s\S]*\}/);
    if (objectMatch) {
      return JSON.parse(objectMatch[0]);
    }
    const arrayMatch = text.match(/\[[\s\S]*\]/);
    if (arrayMatch) {
      return JSON.parse(arrayMatch[0]);
    }
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function calculateXp(evaluations: any[]): number {
  let totalXp = 0;
  for (const item of evaluations) {
    const score = typeof item.score === 'number' ? item.score : 5;
    let xp = 10;
    if (score >= 8) xp += 20;
    else if (score >= 6) xp += 10;
    totalXp += xp;
  }
  return totalXp;
}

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
    const { answers, topic } = body;

    if (!answers || typeof answers !== 'object') {
      return NextResponse.json({ error: 'Answers required' }, { status: 400 });
    }

    // Filter out empty answers
    const questionList = Object.entries(answers)
      .filter(([_, answer]) => answer && typeof answer === 'string' && answer.trim().length > 0)
      .map(([question, answer]) => ({
        question,
        answer
      }));

    if (questionList.length === 0) {
      return NextResponse.json({ error: 'No answers to evaluate' }, { status: 400 });
    }

    // Get user interests for personalization
    let userInterests: any[] = [];
    try {
      userInterests = await getInterests(user.id);
    } catch (err) {
      console.error('Failed to get interests:', err);
    }
    const interestTopics = userInterests.slice(0, 5).map((i: any) => i.topic).join(', ');

    const prompt = `You are evaluating a student's answers to Socratic follow-up questions.

STUDENT PROFILE:
- Name: ${user.name}
- Age: ${user.age}
- Interests: ${interestTopics || 'None specified'}
- Current Topic: ${topic || 'General'}

QUESTIONS AND ANSWERS TO EVALUATE:
${questionList.map((q, i) => `Question ${i + 1}: ${q.question}
Student's Answer: ${q.answer}`).join('\n\n')}

For EACH answer, evaluate understanding (0-10):
- 0-3: Wrong or completely missed the point
- 4-6: Partially correct, shows some understanding but incomplete  
- 7-8: Good understanding, minor gaps
- 9-10: Excellent understanding, shows critical thinking

IMPORTANT: 
1. You MUST include the EXACT question text in the "question" field
2. You MUST include the EXACT answer in the "answer" field
3. Provide encouraging, constructive feedback that connects to their interests when possible
4. Based on their answers, suggest 3 deeper questions they could ask next to learn more about this topic

Return ONLY valid JSON object in this exact format:
{"evaluations": [{"question": "EXACT question text", "answer": "EXACT answer text", "score": 7, "feedback": "your feedback"}], "suggestedQuestions": ["Question 1 they could ask?", "Question 2?", "Question 3?"]}`;

    let text;
    try {
      const result = await generateText({
        model: groq(GROQ_MODEL),
        prompt,
      });
      text = result.text;
    } catch (aiError: any) {
      console.error('AI generation failed:', aiError);
      const errorMsg = aiError.message || '';
      if (errorMsg.includes('rate') || errorMsg.includes('limit') || errorMsg.includes('429')) {
        return NextResponse.json({ error: 'Rate limit exceeded. Please wait a moment and try again.', retry: true }, { status: 429 });
      }
      return NextResponse.json({ error: 'AI generation failed. Please try again.' }, { status: 500 });
    }

    console.log('Raw AI response:', text);
    
    let parsed = parseJsonResponse(text);
    console.log('Parsed response:', parsed);
    
    // Handle both old format (just evaluations array) and new format (object with evaluations + suggestedQuestions)
    let evaluations: any[] = [];
    let suggestedQuestions: string[] = [];
    
    if (parsed && Array.isArray(parsed)) {
      // Old format: just an array of evaluations
      evaluations = parsed;
      suggestedQuestions = [];
    } else if (parsed && parsed.evaluations && Array.isArray(parsed.evaluations)) {
      // New format: object with evaluations and suggestedQuestions
      evaluations = parsed.evaluations;
      suggestedQuestions = parsed.suggestedQuestions || [];
    }
    
    if (!evaluations || evaluations.length === 0) {
      console.error('Failed to parse AI response - no evaluations:', text);
      return NextResponse.json({ 
        error: 'Failed to evaluate answers. Please try again.',
        retry: true 
      }, { status: 500 });
    }

    const xpEarned = calculateXp(evaluations);

    const avgScore = evaluations.reduce((sum: number, e: any) => sum + (typeof e.score === 'number' ? e.score : 5), 0) / evaluations.length;
    
    try {
      await updateInterestAfterAnswer(user.id, topic || 'General', avgScore, xpEarned);
    } catch (err) {
      console.error('Failed to update interest:', err);
    }

    let session;
    try {
      session = await getLatestSession(user.id, topic || 'General');
    } catch (err) {
      console.error('Failed to get session:', err);
    }
    
    if (session) {
      const currentLevel = session.current_level || 1;
      let newLevel = currentLevel;
      if (avgScore >= 8 && currentLevel < 3) newLevel = currentLevel + 1;
      else if (avgScore < 4 && currentLevel > 1) newLevel = currentLevel - 1;
      
      if (newLevel !== currentLevel) {
        try {
          await updateSessionLevel(session.id, newLevel);
        } catch (err) {
          console.error('Failed to update session level:', err);
        }
      }
    } else {
      try {
        await createSession(user.id, topic || 'General', 1);
      } catch (err) {
        console.error('Failed to create session:', err);
      }
    }

    try {
      await checkAndUpdateStreak(user.id);
    } catch (err) {
      console.error('Failed to update streak:', err);
    }
    
    let stats = { xp: 0, streak: 0 };
    try {
      stats = await getUserStats(user.id);
    } catch (err) {
      console.error('Failed to get stats:', err);
    }

    return NextResponse.json({
      evaluations,
      suggestedQuestions,
      xpEarned,
      stats,
    });

  } catch (error) {
    console.error('Evaluation error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to evaluate' },
      { status: 500 }
    );
  }
}
