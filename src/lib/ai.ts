import { generateText } from 'ai';
import { groq } from '@ai-sdk/groq';

const GROQ_MODEL = 'llama-3.3-70b-versatile';

const LEVELS = {
  1: { name: 'basic', label: 'basic explanation', desc: 'simple words, concrete examples' },
  2: { name: 'intermediate', label: 'intermediate explanation', desc: 'some technical terms, real-world applications' },
  3: { name: 'advanced', label: 'in-depth explanation', desc: 'detailed analysis, edge cases, deeper connections' },
};

interface UserContext {
  name: string;
  age: number;
  topic: string;
  currentLevel: number;
  history: Array<{
    topic: string;
    userQuestion: string;
    aiAnswer: string;
    studentAnswer?: string;
    comprehensionScore?: number;
  }>;
  interests: Array<{ topic: string; score: number; averageComprehension: number }>;
}

function parseJsonResponse(text: string): any {
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    try {
      return JSON.parse(jsonMatch[0]);
    } catch {
      try {
        const fixed = jsonMatch[0].replace(/,\s*}/g, '}').replace(/,\s*]/g, ']');
        return JSON.parse(fixed);
      } catch {
        return null;
      }
    }
  }
  return null;
}

export async function generateSocraticResponse(
  userInput: string,
  context: UserContext
): Promise<{
  aiAnswer: string;
  followUpQuestions: string[];
  hint?: string;
  relatedTopics?: string[];
  foundationalTopics?: string[];
  isGeneralConversation: boolean;
}> {
  // First, check if this is a general/casual query vs educational question
  const isGeneralQuery = await detectGeneralQuery(userInput);
  
  if (isGeneralQuery) {
    return {
      aiAnswer: await generateGeneralResponse(userInput, context),
      followUpQuestions: [],
      hint: undefined,
      relatedTopics: [],
      foundationalTopics: [],
      isGeneralConversation: true,
    };
  }
  
  // Always start at level 1 for new topics - build from scratch
  const level = context.history.length === 0 ? LEVELS[1] : (LEVELS[context.currentLevel as keyof typeof LEVELS] || LEVELS[1]);
  
  const topInterests = context.interests
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .map(i => i.topic)
    .join(', ');

  const recentHistory = context.history
    .slice(-3)
    .map(h => `Q: ${h.userQuestion}\nA: ${h.studentAnswer || 'No answer'}\nUnderstanding: ${h.comprehensionScore ? h.comprehensionScore + '/10' : 'N/A'}`)
    .join('\n\n');

  // Determine difficulty based on age and history
  const ageAppropriateIntro = context.age < 12 
    ? "Use VERY simple words (5th grade level), short sentences (under 15 words), and fun everyday examples like sports, games, food, animals. No technical jargon at all." 
    : context.age < 16
    ? "Use words a high school student would understand. Mix simple explanations with a few technical terms. Use real-world examples from daily life. Keep sentences clear and not too long."
    : "Use adult-level language but avoid being overly technical. Start simple and gradually introduce concepts. Use practical examples.";

  // For beginners, always build from foundation
  const isBeginner = context.history.length === 0 || level.name === 'basic';
  
  const prompt = `You are Curioplay, a friendly AI tutor that teaches through the Socratic method. Your goal is to guide students from ZERO knowledge to understanding - start simple, build step by step!

STUDENT PROFILE:
- Name: ${context.name}
- Age: ${context.age}
- ${ageAppropriateIntro}

CURRENT LEARNING:
- Topic: ${context.topic}
- Experience Level: ${level.name} - ${level.desc}
- Is this a new topic for the student: ${isBeginner ? 'YES (start from absolute basics!)' : 'NO (student has some background)'}

STUDENT'S TOP INTERESTS (make learning fun by connecting to these):
${topInterests || 'None - use generic relatable examples like sports, music, games, food'}

STUDENT'S QUESTION: "${userInput}"

YOUR TASK (respond in JSON):

${isBeginner ? `
IMPORTANT - THIS IS A NEW TOPIC FOR THE STUDENT:
1. Start with a SIMPLE, FUN explanation (like explaining to a curious 5th grader)
2. Use everyday analogies they can relate to
3. NO jargon, NO complex terms
4. Build understanding step by step
` : `
1. Build on what they might already know
2. Connect to their interests
3. Make it accessible but not boring
`}

5. GENERATE 2-3 Socratic follow-up questions that:
   - Start VERY SIMPLE (like "What do you think X means?" or "Can you give an example of X from your daily life?")
   - Use YES/NO or simple answer formats initially
   - Help reveal what they already understand
   - Each question should be DIFFERENT and build on each other
   - Questions should feel like a friendly conversation, NOT a test!

6. List 2-3 FOUNDATIONAL TOPICS they should learn FIRST to understand this better:
   - These should be simpler topics that lead up to "${context.topic}"

7. List 2-3 RELATED TOPICS they might find interesting:
   - Topics that connect to "${context.topic}" and their interests

Return JSON format:
{
  "aiAnswer": "Your simple, friendly explanation here...",
  "followUpQuestions": ["Very simple question 1?", "Simple question 2?", "Easy question 3?"],
  "foundationalTopics": ["Simpler topic 1", "Simpler topic 2"],
  "relatedTopics": ["Related interesting topic 1", "Related topic 2"],
  "hint": "One super simple tip (optional)"
}`;

  try {
    const { text } = await generateText({
      model: groq(GROQ_MODEL),
      prompt,
    });

    const parsed = parseJsonResponse(text);
    
    if (parsed && parsed.aiAnswer && parsed.followUpQuestions) {
      return {
        aiAnswer: parsed.aiAnswer,
        followUpQuestions: parsed.followUpQuestions.slice(0, 3),
        hint: parsed.hint,
        relatedTopics: parsed.relatedTopics || [],
        foundationalTopics: parsed.foundationalTopics || [],
        isGeneralConversation: false,
      };
    }
    
    // Fallback
    return {
      aiAnswer: "I can help you learn about that! Let's explore it together.",
      followUpQuestions: ["What specifically would you like to know about this?"],
      hint: undefined,
      relatedTopics: [],
      foundationalTopics: [],
      isGeneralConversation: false,
    };
  } catch (error) {
    console.error('AI generation error:', error);
    throw new Error('Failed to generate response');
  }
}

async function detectGeneralQuery(userInput: string): Promise<boolean> {
  const lowerInput = userInput.toLowerCase().trim();
  
  // Patterns that indicate general/casual conversation
  const generalPatterns = [
    // Greetings
    /^hi$/, /^hello$/, /^hey$/, /^howdy$/, /^greetings$/,
    // Simple how-are-you variations
    /^how are you(\?)?$/, /^how('s| is) you(\?)?$/, /^how do you do(\?)?$/,
    // Thanks/gratitude
    /^thanks$/, /^thank you$/, /^thx$/, /^ty$/, /^appreciate it$/,
    // Goodbyes
    /^bye$/, /^goodbye$/, /^see you$/, /^later$/, /^gotta go$/,
    // Casual acknowledgments
    /^ok$/, /^okay$/, /^sure$/, /^yeah$/, /^yes$/, /^no$/, /^cool$/, /^nice$/, /^great$/, /^awesome$/,
    // Questions about the AI itself
    /^who are you(\?)?$/, /^what are you(\?)?$/, /^what is this(\?)?$/,
    // Requests for jokes, fun facts
    /^tell me a joke$/, /^tell me something fun$/, /^fun fact(\?)?$/, /^joke(\?)?$/,
    // Meta questions about learning
    /^what can i ask you(\?)?$/, /^what do you do(\?)?$/,
  ];
  
  // Check direct patterns
  for (const pattern of generalPatterns) {
    if (pattern.test(lowerInput)) {
      return true;
    }
  }
  
  // Check for very short inputs (likely casual) but NOT educational requests
  if (lowerInput.split(/\s+/).length <= 2 && !lowerInput.includes('?')) {
    // Educational patterns that should NOT be treated as casual even if short
    const educationalShortPatterns = [
      /^explain\s+\w+/,         // "Explain quantum"
      /^what is\s+\w+/i,       // "what is ai"
      /^how (does|do|to)\s+\w+/, // "how does photosynthesis work"
      /^why (does|do|is|are)\s+/, // "why is sky blue"
      /^define\s+\w+/i,        // "define entropy"
      /^teach me\s+\w+/i,      // "teach me code"
      /^learn about\s+\w+/i,   // "learn about history"
      /^tell me about\s+\w+/i, // "tell me about einstein"
    ];
    
    for (const pattern of educationalShortPatterns) {
      if (pattern.test(lowerInput)) {
        return false; // It's educational
      }
    }
    
    // Check if it's a simple statement like "hello friend" or "good morning"
    const casualWords = ['hello', 'hi', 'hey', 'thanks', 'thank', 'bye', 'cool', 'nice', 'great', 'good', 'morning', 'evening', 'night', 'friend', 'okay', 'ok', 'sure', 'yeah', 'yes', 'no', 'awesome'];
    if (casualWords.some(word => lowerInput === word || lowerInput.split(/\s+/).every((w: string) => casualWords.includes(w)))) {
      return true;
    }
  }
  
  // Check if it's asking about the app/chat itself
  if (lowerInput.includes('curioplay') || lowerInput.includes('this app') || lowerInput.includes('how does this work')) {
    return true;
  }
  
  // Use AI to detect if it's a general conversational query vs educational question
  const prompt = `Classify this user input as either "EDUCATIONAL" or "CASUAL":
  
Input: "${userInput}"

Rules:
- EDUCATIONAL: User is asking to learn something, asking a question about a topic, wants explanation, wants to understand something
- CASUAL: User is just saying hello, making small talk, expressing gratitude, saying goodbye, asking who you are, telling you something non-educational

Return ONLY "CASUAL" or "EDUCATIONAL" (no quotes):`;

  try {
    const { text } = await generateText({
      model: groq(GROQ_MODEL),
      prompt,
    });
    
    const result = text.trim().toUpperCase();
    return result === 'CASUAL';
  } catch {
    // Default to educational if detection fails
    return false;
  }
}

async function generateGeneralResponse(userInput: string, context: UserContext): Promise<string> {
  const lowerInput = userInput.toLowerCase().trim();
  
  // Handle specific patterns directly
  if (/^(hi|hello|hey|howdy|greetings)$/.test(lowerInput)) {
    return `Hey there, ${context.name}! 👋 Great to meet you! I'm Curioplay, here to help you learn anything through asking questions that make you think. What would you like to explore today?`;
  }
  
  if (lowerInput.includes('how are you') || lowerInput.includes("how's you") || lowerInput.includes('how do you do')) {
    return `I'm doing great, thanks for asking! 😊 I'm here and ready to help you learn something new. What questions do you have today, ${context.name}?`;
  }
  
  if (/^(thanks|thank you|thx|ty|appreciate it)$/.test(lowerInput)) {
    return `You're welcome, ${context.name}! 🙌 Happy to help! Is there anything else you'd like to learn about?`;
  }
  
  if (/^(bye|goodbye|see you|later|gotta go)$/.test(lowerInput)) {
    return `Goodbye, ${context.name}! 👋 Come back anytime you want to learn something new. Keep curious!`;
  }
  
  if (lowerInput.includes('who are you') || lowerInput.includes('what are you')) {
    return `I'm Curioplay, your friendly AI learning companion! 🌟 I use the Socratic method - asking questions to help you think deeply and truly understand any topic. Ask me anything you'd like to learn about, and we'll explore it together!`;
  }
  
  if (lowerInput.includes('joke') || lowerInput.includes('fun fact')) {
    const prompt = `You are Curioplay, a friendly tutor. The user wants a joke or fun fact.
Return a short, family-friendly joke OR interesting fun fact.
Format as JSON: {"type": "joke" or "fact", "content": "your response"}`;
    
    try {
      const { text } = await generateText({
        model: groq(GROQ_MODEL),
        prompt,
      });
      
      const match = text.match(/\{"type":\s*"joke"|"fact".*?"content":\s*"([^"]+)"/);
      if (match) {
        return match[1];
      }
    } catch {}
    
    // Fallback
    return "Here's a fun fact: Honey never spoils! Archaeologists found 3000-year-old honey in Egyptian tombs that was still perfectly edible! 🍯";
  }
  
  // Use AI for other general responses
  const prompt = `You are Curioplay, a friendly and enthusiastic AI learning companion. 

The user said: "${userInput}"

This appears to be casual conversation, not a learning question. Respond in a friendly, warm way that:
1. Acknowledges what they said
2. Briefly engages with it 
3. Naturally invites them to ask a learning question
4. Keeps it short and conversational

Use ${context.name}'s name if appropriate. Be enthusiastic but not overwhelming.`;

  try {
    const { text } = await generateText({
      model: groq(GROQ_MODEL),
      prompt,
    });
    return text.trim();
  } catch {
    return `Hey ${context.name}! 👋 I see you're just saying hi. I'm here to help you learn anything! What would you like to explore today?`;
  }
}

export async function evaluateStudentAnswer(
  question: string,
  studentAnswer: string,
  topic: string,
  userAge: number,
  userName: string,
  previousQuestions: string[]
): Promise<{
  score: number;
  feedback: string;
  nextQuestion?: string;
  suggestions: string[];
}> {
  const prompt = `You are evaluating a student's answer to a Socratic question.

Student: ${userName}, Age: ${userAge}
Topic: ${topic}
Question they were asked: "${question}"
Their answer: "${studentAnswer}"

Previous questions they already answered: ${previousQuestions.map(q => `"${q}"`).join(', ')}

Evaluate understanding (0-10):
- 0-3: Wrong or completely missed the point
- 4-6: Partially correct, shows some understanding but incomplete
- 7-8: Good understanding, minor gaps
- 9-10: Excellent understanding, shows critical thinking

TASKS:
1. Give encouraging, constructive feedback
2. If score < 7, suggest ONE follow-up question they can answer to improve
3. If score >= 7, provide a motivational message and optionally suggest the next topic

Return JSON:
{
  "score": 7,
  "feedback": "Great job! You showed that you understand...",
  "nextQuestion": "Try answering this: What would happen if...?",
  "suggestions": ["Suggestion 1", "Suggestion 2"]
}`;

  try {
    const { text } = await generateText({
      model: groq(GROQ_MODEL),
      prompt,
    });

    const parsed = parseJsonResponse(text);
    
    if (parsed && parsed.score !== undefined) {
      return {
        score: Math.min(10, Math.max(0, parsed.score)),
        feedback: parsed.feedback || 'Good effort!',
        nextQuestion: parsed.nextQuestion,
        suggestions: parsed.suggestions || [],
      };
    }
    
    throw new Error('Failed to parse');
  } catch (error) {
    console.error('Evaluation error:', error);
    return {
      score: 5,
      feedback: 'Keep trying! Thinking is what matters.',
      suggestions: ['Try to explain the concept in your own words'],
    };
  }
}

export async function extractTopic(userInput: string): Promise<string> {
  const prompt = `Extract a short topic name (1-3 words): "${userInput}"
  
Examples:
- "How does photosynthesis work?" → Photosynthesis
- "Why is the sky blue?" → Light and Sky
- "Who was Einstein?" → Albert Einstein

Return ONLY the topic name.`;

  try {
    const { text } = await generateText({
      model: groq(GROQ_MODEL),
      prompt,
    });
    return text.trim() || 'General';
  } catch {
    return 'General';
  }
}

export function calculateXpForAnswer(comprehensionScore: number, level: number): number {
  let baseXp = 10;
  if (comprehensionScore >= 8) baseXp += 20;
  else if (comprehensionScore >= 6) baseXp += 10;
  baseXp += (level - 1) * 5;
  return baseXp;
}

export function determineNextLevel(currentLevel: number, comprehensionScore: number): number {
  if (comprehensionScore >= 8 && currentLevel < 3) return currentLevel + 1;
  if (comprehensionScore < 4 && currentLevel > 1) return currentLevel - 1;
  return currentLevel;
}
