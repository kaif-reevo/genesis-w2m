import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const USERS = ['Kaif', 'Aditya', 'Samarth', 'Hritesh', 'Sai', 'Jayani'];

function getMonday(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  return new Date(d.setDate(diff));
}

function getSunday(date: Date): Date {
  const monday = getMonday(date);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  return sunday;
}

function formatWeekTitle(startDate: Date, endDate: Date): string {
  const formatDate = (date: Date) => {
    const month = date.getMonth() + 1;
    const day = date.getDate();
    const year = String(date.getFullYear()).slice(-2);
    return `${month}/${day}/${year}`;
  };

  return `Week of ${formatDate(startDate)} - ${formatDate(endDate)}`;
}

function generateWeeksThroughNextYear() {
  const weeks: { startDate: Date; endDate: Date; title: string }[] = [];
  const now = new Date();
  const endOfNextYear = new Date(now.getFullYear() + 1, 11, 31);

  let currentDate = getMonday(now);

  while (currentDate <= endOfNextYear) {
    const weekStart = new Date(currentDate);
    const weekEnd = getSunday(currentDate);

    // Set to midnight in PST
    weekStart.setHours(0, 0, 0, 0);
    weekEnd.setHours(23, 59, 59, 999);

    weeks.push({
      startDate: weekStart,
      endDate: weekEnd,
      title: formatWeekTitle(weekStart, weekEnd),
    });

    currentDate.setDate(currentDate.getDate() + 7);
  }

  return weeks;
}

async function main() {
  console.log('Starting seed...');

  // Clear existing data
  console.log('Clearing existing data...');
  await prisma.schedule.deleteMany();
  await prisma.week.deleteMany();
  await prisma.user.deleteMany();

  // Seed users
  console.log('Seeding users...');
  for (const name of USERS) {
    await prisma.user.create({
      data: { name },
    });
    console.log(`✓ Created user: ${name}`);
  }

  // Seed weeks
  console.log('Seeding weeks...');
  const weeks = generateWeeksThroughNextYear();
  let createdWeeksCount = 0;

  for (const week of weeks) {
    await prisma.week.create({
      data: {
        title: week.title,
        startDate: week.startDate,
        endDate: week.endDate,
      },
    });
    createdWeeksCount++;
  }

  console.log(`✓ Created ${createdWeeksCount} weeks`);

  console.log('Seed completed successfully!');
  console.log(`- ${USERS.length} users created`);
  console.log(`- ${createdWeeksCount} weeks created`);
}

main()
  .catch((e) => {
    console.error('Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
