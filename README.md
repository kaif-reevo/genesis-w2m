# Genesis2Meet

A streamlined scheduling coordination tool for the Genesis scriptwriting team. Built with Next.js 14, Vercel Postgres, and Prisma.

## Features

- **Dual-view interface**: See team availability heatmap alongside your personal schedule
- **Click-and-drag selection**: Quickly mark your available time blocks
- **Real-time updates**: Changes sync immediately across all views
- **Timezone-aware**: All times stored in PST, displayed in your local timezone
- **15-minute granularity**: Precise scheduling with 15-minute time blocks
- **Zero authentication**: Simple dropdown selection for user identification
- **Responsive heatmap**: Color-coded visualization showing overlapping availability

## Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Database**: Vercel Postgres (free tier)
- **ORM**: Prisma
- **Styling**: Tailwind CSS
- **Language**: TypeScript
- **Hosting**: Vercel

## Prerequisites

- Node.js 18+ and npm
- A Vercel account (for database hosting)
- Git (optional, for version control)

## Local Development Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Set Up Database

#### Option A: Vercel Postgres (Recommended)

1. Go to [Vercel Dashboard](https://vercel.com/dashboard)
2. Create a new Postgres database in the Storage tab
3. Copy the connection strings (you'll see `POSTGRES_URL`, `PRISMA_DATABASE_URL`, and `DATABASE_URL`)
4. Create `.env.local` in the project root:

```bash
POSTGRES_URL="your-postgres-url"
PRISMA_DATABASE_URL="your-prisma-database-url"
DATABASE_URL="your-database-url"
```

#### Option B: Local Postgres

1. Install and start PostgreSQL locally
2. Create a database named `genesis2meet`
3. Create `.env.local`:

```bash
POSTGRES_URL="postgresql://username:password@localhost:5432/genesis2meet"
PRISMA_DATABASE_URL="postgresql://username:password@localhost:5432/genesis2meet"
DATABASE_URL="postgresql://username:password@localhost:5432/genesis2meet"
```

### 3. Initialize Database

Run Prisma migrations to create tables:

```bash
npx prisma db push
```

Generate Prisma client:

```bash
npx prisma generate
```

### 4. Seed the Database

Populate with users (Kaif, Aditya, Samarth, Hritesh, Sai, Jayani) and weeks through end of next year:

```bash
npm run db:seed
```

You should see output like:
```
✓ Created user: Kaif
✓ Created user: Aditya
...
✓ Created 60 weeks
```

### 5. Start Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Usage

### Landing Page
1. Select your name from the dropdown
2. Select the week you want to view/edit
3. Click "View Schedule"

### Schedule Page
- **Left side**: Heatmap showing all team members' availability
  - Darker green = more people available
  - Hover over blocks to see who's available
- **Right side**: Your editable schedule
  - Click and drag to select available times
  - Drag over selected blocks to deselect
  - Changes save automatically

## Deployment to Vercel

### 1. Push to GitHub

```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/yourusername/genesis2meet.git
git push -u origin main
```

### 2. Deploy on Vercel

1. Go to [Vercel Dashboard](https://vercel.com/dashboard)
2. Click "Add New..." → "Project"
3. Import your GitHub repository
4. Vercel will auto-detect Next.js settings
5. Click "Deploy"

### 3. Connect Database

1. In your Vercel project, go to "Storage" tab
2. Create a new Postgres database (or connect existing one)
3. Vercel will automatically add environment variables to your project

### 4. Run Migrations and Seed

After deployment, run these commands in Vercel's terminal or locally with production env:

```bash
# Push database schema
npx prisma db push

# Seed data
npm run db:seed
```

Alternatively, you can use Vercel's CLI:

```bash
vercel env pull .env.local  # Pull production env vars
npx prisma db push
npm run db:seed
```

### 5. Visit Your App

Your app will be live at `https://your-project-name.vercel.app`

## Project Structure

```
genesis2meet/
├── app/
│   ├── page.tsx                    # Landing page (user/week selection)
│   ├── schedule/page.tsx           # Grid view page
│   ├── layout.tsx                  # Root layout
│   ├── globals.css                 # Global styles
│   └── api/
│       ├── users/route.ts          # GET all users
│       ├── weeks/route.ts          # GET all weeks
│       ├── schedule/route.ts       # GET/PATCH user schedule
│       └── schedules/week/route.ts # GET all schedules for a week
├── components/
│   ├── UserWeekSelector.tsx        # Dropdown component
│   ├── HeatmapGrid.tsx             # Read-only team view
│   ├── EditableGrid.tsx            # User's editable schedule
│   └── TimeBlockTooltip.tsx        # Hover tooltip
├── lib/
│   ├── prisma.ts                   # Prisma client
│   ├── timezoneUtils.ts            # Timezone conversion functions
│   └── utils.ts                    # General utilities
├── prisma/
│   ├── schema.prisma               # Database schema
│   └── seed.ts                     # Seed script
└── DESIGN.md                       # Detailed design document
```

## Database Schema

### Users
- `id`: Auto-incrementing primary key
- `name`: Unique user name

### Weeks
- `id`: Auto-incrementing primary key
- `title`: Week display string (e.g., "Week of 11/7/25 - 11/14/25")
- `startDate`: Monday of the week (PST)
- `endDate`: Sunday of the week (PST)

### Schedules
- `id`: Auto-incrementing primary key
- `userId`: Foreign key to Users
- `weekId`: Foreign key to Weeks
- `selectedSchedule`: JSON array of `{dayIndex, timeBlockIndex}` objects
- `updatedAt`: Auto-updated timestamp
- **Unique constraint**: `(userId, weekId)`

## Timezone Handling

- **Storage**: All time blocks stored in **PST** (Pacific Standard Time)
- **Display**: Times automatically converted to user's local timezone
- **Time block indexing**:
  - `dayIndex`: 0 (Monday) → 6 (Sunday)
  - `timeBlockIndex`: 0 (12:00 AM) → 95 (11:45 PM)
  - Each block represents 15 minutes

## API Routes

### `GET /api/users`
Returns all users for dropdown.

### `GET /api/weeks`
Returns all weeks for dropdown.

### `GET /api/schedule?userId=X&weekId=Y`
Returns a user's schedule for a specific week. Creates empty schedule if doesn't exist.

### `PATCH /api/schedule`
Updates a user's schedule.
```json
{
  "userId": 1,
  "weekId": 5,
  "selectedSchedule": [
    { "dayIndex": 0, "timeBlockIndex": 36 },
    { "dayIndex": 1, "timeBlockIndex": 48 }
  ]
}
```

### `GET /api/schedules/week?weekId=Y`
Returns all users' schedules for a specific week (for heatmap).

## Useful Commands

```bash
# Development
npm run dev              # Start dev server
npm run build            # Build for production
npm start                # Start production server
npm run lint             # Run ESLint

# Database
npx prisma studio        # Open Prisma Studio (visual DB editor)
npx prisma db push       # Push schema changes to DB
npx prisma generate      # Generate Prisma client
npm run db:seed          # Seed database

# Vercel
vercel                   # Deploy to preview
vercel --prod            # Deploy to production
vercel env pull          # Pull environment variables
```

## Troubleshooting

### Database Connection Issues
- Ensure `.env.local` has correct connection strings
- Check that your IP is allowlisted in Vercel Postgres settings
- Verify database is running (if local Postgres)

### Prisma Client Errors
```bash
npx prisma generate      # Regenerate client
rm -rf node_modules/.prisma  # Clear cache
npm install              # Reinstall
```

### Build Failures on Vercel
- Check that environment variables are set in Vercel dashboard
- Ensure `prisma generate` runs as part of build (it's in `postinstall` script)
- Review build logs for specific errors

### Timezone Display Issues
- Clear browser cache
- Check that `Intl.DateTimeFormat` is supported in your browser
- Time labels are generated on page load; refresh if timezone changes

## Contributing

This is a private team tool. For bug reports or feature requests, contact the Genesis team lead.

## License

Private - Genesis Scriptwriting Team

---

**Built with ❤️ for the Genesis Team**
