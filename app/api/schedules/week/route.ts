import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// GET /api/schedules/week?weekId=5
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const weekId = searchParams.get('weekId');

    if (!weekId) {
      return NextResponse.json({ error: 'weekId is required' }, { status: 400 });
    }

    const weekIdNum = parseInt(weekId);

    if (isNaN(weekIdNum)) {
      return NextResponse.json(
        { error: 'weekId must be a valid number' },
        { status: 400 }
      );
    }

    // Fetch all schedules for this week
    const schedules = await prisma.schedule.findMany({
      where: { weekId: weekIdNum },
      include: {
        user: true,
      },
    });

    // Transform to simpler format for frontend
    const schedulesData = schedules.map((schedule) => ({
      userId: schedule.userId,
      userName: schedule.user.name,
      selectedSchedule: schedule.selectedSchedule,
    }));

    return NextResponse.json({ schedules: schedulesData });
  } catch (error) {
    console.error('Error fetching week schedules:', error);
    return NextResponse.json(
      { error: 'Failed to fetch week schedules' },
      { status: 500 }
    );
  }
}
