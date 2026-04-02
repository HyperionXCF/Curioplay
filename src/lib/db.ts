import { neon } from '@neondatabase/serverless';

const sql = neon(process.env.DATABASE_URL!);

export { sql };

// First, ensure required columns exist
async function ensureColumns() {
  try {
    // Add missing columns if they don't exist
    await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS xp INTEGER DEFAULT 0`;
    await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS streak INTEGER DEFAULT 0`;
    await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS last_active_date TIMESTAMP`;
    await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW()`;
  } catch (e) {
    // Columns might already exist, ignore
  }
}

// Ensure interest table has required columns
async function ensureInterestColumns() {
  try {
    await sql`ALTER TABLE interest ADD COLUMN IF NOT EXISTS score INTEGER DEFAULT 1`;
    await sql`ALTER TABLE interest ADD COLUMN IF NOT EXISTS average_comprehension FLOAT DEFAULT 5.0`;
    await sql`ALTER TABLE interest ADD COLUMN IF NOT EXISTS last_studied TIMESTAMP`;
    await sql`ALTER TABLE interest ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW()`;
  } catch (e) {
    // Columns might already exist, ignore
  }
}

// User queries
export async function getUserByEmail(email: string) {
  await ensureColumns();
  const result = await sql`SELECT * FROM users WHERE email = ${email} LIMIT 1`;
  return result[0] || null;
}

export async function getUserById(id: number) {
  const result = await sql`SELECT * FROM users WHERE id = ${id} LIMIT 1`;
  return result[0] || null;
}

export async function createUser(name: string, email: string, passwordHash: string, age: number) {
  await ensureColumns();
  const result = await sql`
    INSERT INTO users (name, email, hashed_password, age, xp, streak, created_at)
    VALUES (${name}, ${email}, ${passwordHash}, ${age}, 0, 0, NOW())
    RETURNING id, email
  `;
  return result[0];
}

export async function updateUserXp(id: number, xpToAdd: number) {
  await sql`
    UPDATE users 
    SET xp = COALESCE(xp, 0) + ${xpToAdd}
    WHERE id = ${id}
  `;
}

export async function updateUserStreak(id: number, newStreak: number) {
  await sql`
    UPDATE users 
    SET streak = ${newStreak}, last_active_date = NOW()
    WHERE id = ${id}
  `;
}

// Session queries (table is "session" not "sessions")
export async function getLatestSession(userId: number, topic: string) {
  const result = await sql`
    SELECT * FROM session 
    WHERE user_id = ${userId} AND topic = ${topic}
    ORDER BY session_start DESC
    LIMIT 1
  `;
  return result[0] || null;
}

export async function createSession(userId: number, topic: string, currentLevel: number = 1) {
  const result = await sql`
    INSERT INTO session (user_id, topic, current_level, session_start)
    VALUES (${userId}, ${topic}, ${currentLevel}, NOW())
    RETURNING *
  `;
  return result[0];
}

export async function updateSessionLevel(sessionId: number, currentLevel: number) {
  await sql`
    UPDATE session 
    SET current_level = ${currentLevel}
    WHERE session_id = ${sessionId}
  `;
}

// Interest queries (table is "interest" not "interests")
export async function getInterests(userId: number) {
  await ensureInterestColumns();
  const result = await sql`
    SELECT * FROM interest 
    WHERE user_id = ${userId}
    ORDER BY score DESC
  `;
  return result;
}

export async function getInterest(userId: number, topic: string) {
  await ensureInterestColumns();
  const result = await sql`
    SELECT * FROM interest 
    WHERE user_id = ${userId} AND topic = ${topic}
    LIMIT 1
  `;
  return result[0] || null;
}

export async function createInterest(userId: number, topic: string, comprehensionScore: number) {
  await ensureInterestColumns();
  await sql`
    INSERT INTO interest (user_id, topic, score, average_comprehension, last_studied, created_at)
    VALUES (${userId}, ${topic}, 1, ${comprehensionScore}, NOW(), NOW())
  `;
}

export async function updateInterest(userId: number, topic: string, comprehensionScore: number) {
  const existing = await getInterest(userId, topic);
  if (existing) {
    const newScore = existing.score + 1;
    const newAvgComprehension = 
      ((existing.average_comprehension * existing.score) + comprehensionScore) / newScore;
    
    await sql`
      UPDATE interest 
      SET score = ${newScore}, 
          average_comprehension = ${newAvgComprehension},
          last_studied = NOW()
      WHERE user_id = ${userId} AND topic = ${topic}
    `;
  } else {
    await createInterest(userId, topic, comprehensionScore);
  }
}

// History queries (table is "history")
export async function getHistory(userId: number, limit: number = 10) {
  const result = await sql`
    SELECT * FROM history 
    WHERE user_id = ${userId}
    ORDER BY searched_at DESC
    LIMIT ${limit}
  `;
  return result;
}

export async function createHistory(
  userId: number, 
  topic: string, 
  userQuestion: string, 
  aiAnswer: string,
  socraticQuestion: string
) {
  const result = await sql`
    INSERT INTO history (user_id, topic, user_question, ai_answer, ai_counter_question, searched_at)
    VALUES (${userId}, ${topic}, ${userQuestion}, ${aiAnswer}, ${socraticQuestion}, NOW())
    RETURNING *
  `;
  return result[0];
}

export async function updateHistoryWithAnswer(
  historyId: number, 
  studentAnswer: string, 
  comprehensionScore: number,
  xpEarned: number
) {
  await sql`
    UPDATE history 
    SET user_question = user_question || ' | Student: ' || ${studentAnswer},
        ai_answer = ai_answer || ' | Score: ' || ${comprehensionScore}
    WHERE history_id = ${historyId}
  `;
}

export async function getLatestHistoryByQuestion(userId: number, socraticQuestion: string) {
  const result = await sql`
    SELECT * FROM history 
    WHERE user_id = ${userId} AND ai_counter_question = ${socraticQuestion}
    ORDER BY searched_at DESC
    LIMIT 1
  `;
  return result[0] || null;
}

// Stats queries
export async function getUserStats(userId: number) {
  const user = await getUserById(userId);
  const interests = await getInterests(userId);
  const sessionsResult = await sql`
    SELECT * FROM session 
    WHERE user_id = ${userId}
    ORDER BY session_start DESC
  `;
  const historyResult = await sql`
    SELECT * FROM history 
    WHERE user_id = ${userId}
    ORDER BY searched_at DESC
    LIMIT 20
  `;

  const masteredTopics = interests
    .filter((i: any) => i.average_comprehension >= 8 && i.score >= 3)
    .map((i: any) => i.topic);

  const weakTopics = interests
    .filter((i: any) => i.average_comprehension < 5)
    .map((i: any) => i.topic);

  const totalQuestionsAnswered = historyResult.filter((h: any) => h.student_answer !== null).length;

  return {
    xp: user?.xp || 0,
    streak: user?.streak || 0,
    totalTopics: interests.length,
    masteredTopics,
    weakTopics,
    totalSessions: sessionsResult.length,
    totalQuestionsAnswered,
    recentActivity: historyResult.slice(0, 10),
  };
}
