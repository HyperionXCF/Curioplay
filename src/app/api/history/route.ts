import { NextRequest, NextResponse } from 'next/server';
import { getUserByEmail } from '@/lib/db';
import { decodeAccessToken } from '@/lib/auth';
import { sql } from '@/lib/db';

export async function GET(request: NextRequest) {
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

    // Get recent history grouped by session
    const history = await sql`
      SELECT 
        history_id,
        topic,
        user_question,
        ai_answer,
        ai_counter_question,
        student_answer,
        comprehension_score,
        searched_at
      FROM history 
      WHERE user_id = ${user.id}
      ORDER BY searched_at DESC
      LIMIT 50
    `;

    // Group by topic
    const sessionsMap = new Map();
    history.forEach((h: any) => {
      if (!sessionsMap.has(h.topic)) {
        sessionsMap.set(h.topic, {
          topic: h.topic,
          messages: [],
          lastActivity: h.searched_at,
        });
      }
      sessionsMap.get(h.topic).messages.push(h);
    });

    const sessions = Array.from(sessionsMap.values());

    return NextResponse.json({ sessions, history });

  } catch (error) {
    console.error('Get history error:', error);
    return NextResponse.json({ error: 'Failed to fetch history' }, { status: 500 });
  }
}
