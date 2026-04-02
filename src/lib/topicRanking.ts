import { getInterests, getLatestSession, getHistory, getUserStats, updateInterest, updateUserXp, updateUserStreak, updateSessionLevel } from './db';

export async function getTopicSuggestions(userId: number): Promise<string[]> {
  const userInterests = await getInterests(userId);
  
  const topicScores: Map<string, {
    topic: string;
    score: number;
    recency: number;
    frequency: number;
    comprehension: number;
    difficultyGap: number;
    isNew: boolean;
  }> = new Map();

  for (const interest of userInterests) {
    const session = await getLatestSession(userId, interest.topic);
    const topicHistory = await getHistory(userId, 20);
    const topicHistoryFiltered = topicHistory.filter(h => h.topic === interest.topic);

    const lastStudied = interest.last_studied;
    const daysSinceLastStudied = lastStudied 
      ? Math.floor((Date.now() - new Date(lastStudied).getTime()) / (1000 * 60 * 60 * 24))
      : 999;

    const frequency = interest.score;
    const comprehension = interest.average_comprehension || 5.0;
    const currentLevel = session?.current_level || 1;
    const difficultyGap = 3 - currentLevel;

    const recency = Math.max(0, 100 - daysSinceLastStudied * 10);

    const score = 
      (recency * 0.30) +
      (Math.min(frequency, 20) * 5 * 0.20) +
      (comprehension * 10 * 0.30) +
      (difficultyGap * 10 * 0.15);

    topicScores.set(interest.topic, {
      topic: interest.topic,
      score,
      recency,
      frequency,
      comprehension,
      difficultyGap,
      isNew: frequency === 0,
    });
  }

  const sortedTopics = Array.from(topicScores.values())
    .sort((a, b) => b.score - a.score);

  const suggestions: string[] = [];

  const weakAreas = sortedTopics
    .filter(t => !t.isNew && t.comprehension < 6)
    .slice(0, 2);
  
  const inProgress = sortedTopics
    .filter(t => !t.isNew && t.comprehension >= 6 && t.difficultyGap > 0)
    .slice(0, 3);

  for (const topic of [...weakAreas, ...inProgress].slice(0, 5)) {
    if (!suggestions.includes(topic.topic)) {
      suggestions.push(topic.topic);
    }
  }

  return suggestions;
}

export async function updateInterestAfterAnswer(
  userId: number,
  topic: string,
  comprehensionScore: number,
  xpEarned: number
): Promise<void> {
  await updateInterest(userId, topic, comprehensionScore);
  await updateUserXp(userId, xpEarned);
}

export async function checkAndUpdateStreak(userId: number): Promise<number> {
  const { getUserById } = await import('./db');
  const user = await getUserById(userId);
  
  if (!user) return 0;

  const lastActive = user.last_active_date;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  let newStreak = user.streak || 0;

  if (lastActive) {
    const lastActiveDay = new Date(lastActive);
    lastActiveDay.setHours(0, 0, 0, 0);
    
    const diffDays = Math.floor((today.getTime() - lastActiveDay.getTime()) / (1000 * 60 * 60 * 24));

    if (diffDays === 0) {
      // Same day
    } else if (diffDays === 1) {
      newStreak += 1;
    } else {
      newStreak = 1;
    }
  } else {
    newStreak = 1;
  }

  await updateUserStreak(userId, newStreak);
  return newStreak;
}

export { getUserStats };
