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

    // Get all interests
    const interests = await sql`
      SELECT * FROM interest 
      WHERE user_id = ${user.id}
      ORDER BY score DESC
    `;

    return NextResponse.json({ interests });

  } catch (error) {
    console.error('Get interests error:', error);
    return NextResponse.json({ error: 'Failed to fetch interests' }, { status: 500 });
  }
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
    const { topic, score = 5 } = body;

    if (!topic) {
      return NextResponse.json({ error: 'Topic is required' }, { status: 400 });
    }

    // Check if interest exists
    const existing = await sql`
      SELECT * FROM interest 
      WHERE user_id = ${user.id} AND topic = ${topic}
    `;

    if (existing.length > 0) {
      // Update existing
      await sql`
        UPDATE interest 
        SET score = ${score}, last_studied = NOW()
        WHERE user_id = ${user.id} AND topic = ${topic}
      `;
    } else {
      // Create new
      await sql`
        INSERT INTO interest (user_id, topic, score, average_comprehension, last_studied, created_at)
        VALUES (${user.id}, ${topic}, ${score}, ${score}, NOW(), NOW())
      `;
    }

    return NextResponse.json({ message: 'Interest added successfully' });

  } catch (error) {
    console.error('Add interest error:', error);
    return NextResponse.json({ error: 'Failed to add interest' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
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

    const { searchParams } = new URL(request.url);
    const topic = searchParams.get('topic');

    if (!topic) {
      return NextResponse.json({ error: 'Topic is required' }, { status: 400 });
    }

    await sql`
      DELETE FROM interest 
      WHERE user_id = ${user.id} AND topic = ${topic}
    `;

    return NextResponse.json({ message: 'Interest removed successfully' });

  } catch (error) {
    console.error('Remove interest error:', error);
    return NextResponse.json({ error: 'Failed to remove interest' }, { status: 500 });
  }
}
