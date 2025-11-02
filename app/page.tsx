import { prisma } from '@/lib/prisma';
import UserWeekSelector from '@/components/UserWeekSelector';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const users = await prisma.user.findMany({
    orderBy: { name: 'asc' },
  });

  const weeks = await prisma.week.findMany({
    orderBy: { startDate: 'asc' },
  });

  // Serialize dates for client component
  const serializedWeeks = weeks.map((week) => ({
    id: week.id,
    title: week.title,
    startDate: week.startDate.toISOString(),
    endDate: week.endDate.toISOString(),
  }));

  return <UserWeekSelector users={users} weeks={serializedWeeks} />;
}
