import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// GET /api/schedule?userId=1&weekId=5
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');
    const weekId = searchParams.get('weekId');

    if (!userId || !weekId) {
      return NextResponse.json(
        { error: 'userId and weekId are required' },
        { status: 400 }
      );
    }

    const userIdNum = parseInt(userId);
    const weekIdNum = parseInt(weekId);

    if (isNaN(userIdNum) || isNaN(weekIdNum)) {
      return NextResponse.json(
        { error: 'userId and weekId must be valid numbers' },
        { status: 400 }
      );
    }

    // Find or create schedule
    let schedule = await prisma.schedule.findUnique({
      where: {
        userId_weekId: {
          userId: userIdNum,
          weekId: weekIdNum,
        },
      },
      include: {
        user: true,
        week: true,
      },
    });

    // If no schedule exists, create an empty one
    if (!schedule) {
      schedule = await prisma.schedule.create({
        data: {
          userId: userIdNum,
          weekId: weekIdNum,
          selectedSchedule: [],
        },
        include: {
          user: true,
          week: true,
        },
      });
    }

    return NextResponse.json({ schedule });
  } catch (error) {
    console.error('Error fetching schedule:', error);
    return NextResponse.json(
      { error: 'Failed to fetch schedule' },
      { status: 500 }
    );
  }
}

// PATCH /api/schedule
export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const { userId, weekId, selectedSchedule } = body;

    if (!userId || !weekId || !selectedSchedule) {
      return NextResponse.json(
        { error: 'userId, weekId, and selectedSchedule are required' },
        { status: 400 }
      );
    }

    if (!Array.isArray(selectedSchedule)) {
      return NextResponse.json(
        { error: 'selectedSchedule must be an array' },
        { status: 400 }
      );
    }

    // Upsert schedule
    const schedule = await prisma.schedule.upsert({
      where: {
        userId_weekId: {
          userId,
          weekId,
        },
      },
      update: {
        selectedSchedule,
      },
      create: {
        userId,
        weekId,
        selectedSchedule,
      },
    });

    return NextResponse.json({ success: true, schedule });
  } catch (error) {
    console.error('Error updating schedule:', error);
    return NextResponse.json(
      { error: 'Failed to update schedule' },
      { status: 500 }
    );
  }
}
