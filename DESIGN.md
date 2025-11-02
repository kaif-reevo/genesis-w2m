# Genesis2Meet - Design Document

## Overview
Genesis2Meet is a streamlined scheduling coordination tool for the Genesis scriptwriting team. It allows 6 team members to mark their weekly availability on a shared calendar grid, with a real-time heatmap showing overlapping free times.

## Tech Stack

- **Framework:** Next.js 14+ (App Router)
- **Hosting:** Vercel
- **Database:** Vercel Postgres (free tier)
- **ORM:** Prisma
- **Styling:** Tailwind CSS
- **Language:** TypeScript

## Core Features

### 1. Landing Page (Selection Screen)
- Two dropdown selectors:
  - **User:** Kaif, Aditya, Samarth, Hritesh, Sai, Jayani
  - **Week:** Pre-populated weeks from current date through end of next year (e.g., "Week of 11/7/25 - 11/14/25")
- On selection, navigate to the availability grid view
- On page reload, return to this landing page

### 2. Availability Grid View
Split-screen layout:

#### Left Side: Read-Only Heatmap (All Users)
- Displays aggregated availability for all 6 users for the selected week
- Grid: 7 days (Mon-Sun) × 96 time blocks (12 AM - 12 AM, 15-min increments)
- **Heatmap Color Coding:**
  - Intensity based on number of available users (0-6)
  - Example gradient: white (0) → light green (1-2) → medium green (3-4) → dark green (5-6)
- **Hover Interaction:** Show tooltip with names of users available in that time block
- Updates in real-time when the current user edits their schedule

#### Right Side: Editable Schedule (Current User)
- Same 7×96 grid showing only the current user's availability
- **Interaction:** Click-and-drag to select/deselect time blocks
- Selected blocks highlighted (e.g., blue)
- **Auto-save:** PATCH request on drag release to update database
- On successful save, left side heatmap updates immediately

### 3. Time Block Specifications
- **Granularity:** 15 minutes
- **Total Blocks per Day:** 96 (24 hours × 4 blocks/hour)
- **Total Blocks per Week:** 672 (7 days × 96 blocks)
- **Indexing:**
  - `dayIndex`: 0 (Monday) → 6 (Sunday)
  - `timeBlockIndex`: 0 (12:00 AM - 12:15 AM) → 95 (11:45 PM - 12:00 AM)

## Timezone Handling

### Storage Strategy
- **Database Storage:** All time blocks are stored in **Pacific Standard Time (PST/PDT)**
- **Display Logic:** Convert to user's local timezone on the frontend

### Implementation Approach

#### 1. Timezone Detection
- Use browser's `Intl.DateTimeFormat().resolvedOptions().timeZone` to detect user's timezone
- Store detected timezone in component state or context (not persisted to DB)

#### 2. Conversion Logic
When displaying the grid:
- Time labels (Y-axis) should show in user's local timezone
- Example: If stored as PST 9:00 AM → Display as EST 12:00 PM for user in EST
- **Important:** The underlying `timeBlockIndex` remains PST-based (0-95)

#### 3. Data Flow

**Viewing Schedules:**
```
DB (PST indices) → API → Frontend → Convert labels to user TZ for display
```

**Editing Schedules:**
```
User selects block at "12:00 PM EST" → Convert to PST index (9:00 AM = index 36) → Save to DB
```

#### 4. Edge Cases
- **Cross-day boundaries:** User in EST selecting late evening blocks may map to next day in PST
  - Solution: Use the week's `startDate` as anchor, calculate absolute timestamps, then convert
- **Daylight Saving Time:** JavaScript's `Date` object handles DST automatically
- **Week boundaries:** Since weeks are Mon-Sun, ensure conversions respect day boundaries

#### 5. Implementation Files
- `lib/timezoneUtils.ts`: Helper functions for conversion
  - `convertPSTIndexToLocalTime(timeBlockIndex: number, userTz: string): string`
  - `convertLocalTimeToPSTIndex(localTime: Date, weekStartDate: Date): { dayIndex: number, timeBlockIndex: number }`
  - `getTimeLabels(userTz: string): string[]` - Generate 96 time labels for Y-axis

#### 6. UI Considerations
- Display current timezone indicator in UI header (e.g., "Times shown in EST")
- Optionally allow manual timezone override (dropdown in settings)

### Example Conversion
```typescript
// User in EST (UTC-5) viewing schedule stored in PST (UTC-8)
// DB stores: dayIndex: 0 (Monday), timeBlockIndex: 36 (9:00 AM PST)
// Display shows: "Monday 12:00 PM EST"

// User in EST clicks Monday 3:00 PM EST
// Convert to PST: 12:00 PM PST = timeBlockIndex 48
// Save to DB: {dayIndex: 0, timeBlockIndex: 48}
```

## Data Model

### Database Schema (PostgreSQL via Vercel Postgres)

```prisma
model User {
  id        Int        @id @default(autoincrement())
  name      String     @unique
  schedules Schedule[]

  @@map("users")
}

model Week {
  id        Int        @id @default(autoincrement())
  title     String     @unique // e.g., "Week of 11/7/25 - 11/14/25"
  startDate DateTime   // Monday of the week
  endDate   DateTime   // Sunday of the week
  schedules Schedule[]

  @@map("weeks")
}

model Schedule {
  id               Int      @id @default(autoincrement())
  userId           Int
  weekId           Int
  selectedSchedule Json     // Array of {dayIndex, timeBlockIndex}
  updatedAt        DateTime @default(now()) @updatedAt

  user             User     @relation(fields: [userId], references: [id])
  week             Week     @relation(fields: [weekId], references: [id])

  @@unique([userId, weekId])
  @@map("schedules")
}
```

### SelectedSchedule JSON Structure

Stored as an array of selected time block objects:

```json
[
  { "dayIndex": 0, "timeBlockIndex": 28 },  // Monday 7:00 AM - 7:15 AM
  { "dayIndex": 0, "timeBlockIndex": 29 },  // Monday 7:15 AM - 7:30 AM
  { "dayIndex": 1, "timeBlockIndex": 56 },  // Tuesday 2:00 PM - 2:15 PM
  ...
]
```

**Rationale:**
- Compact storage
- Easy to check if specific block is selected: `selectedSchedule.some(b => b.dayIndex === d && b.timeBlockIndex === t)`
- Simple to render on grid

## API Routes

### 1. `GET /api/schedule?userId=1&weekId=5`
**Purpose:** Fetch schedule for a specific user/week combo

**Response:**
```json
{
  "schedule": {
    "id": 123,
    "userId": 1,
    "weekId": 5,
    "selectedSchedule": [...],
    "user": { "name": "Kaif" },
    "week": { "title": "Week of 11/7/25 - 11/14/25" }
  }
}
```

**Behavior:** If no schedule exists, create a new empty schedule record and return it.

### 2. `GET /api/schedules/week?weekId=5`
**Purpose:** Fetch all 6 users' schedules for a specific week (for heatmap)

**Response:**
```json
{
  "schedules": [
    {
      "userId": 1,
      "userName": "Kaif",
      "selectedSchedule": [...]
    },
    ...
  ]
}
```

### 3. `PATCH /api/schedule`
**Purpose:** Update a user's schedule for a week

**Request Body:**
```json
{
  "userId": 1,
  "weekId": 5,
  "selectedSchedule": [...]
}
```

**Response:**
```json
{
  "success": true,
  "schedule": { "id": 123, "selectedSchedule": [...], "updatedAt": "..." }
}
```

### 4. `GET /api/users`
**Purpose:** Fetch all users for dropdown

**Response:**
```json
{
  "users": [
    { "id": 1, "name": "Kaif" },
    { "id": 2, "name": "Aditya" },
    ...
  ]
}
```

### 5. `GET /api/weeks`
**Purpose:** Fetch all weeks for dropdown (pre-populated through end of next year)

**Response:**
```json
{
  "weeks": [
    { "id": 1, "title": "Week of 11/7/25 - 11/14/25", "startDate": "2025-11-07", "endDate": "2025-11-14" },
    ...
  ]
}
```

## UI/UX Flow

### User Journey
1. User opens site → sees landing page with two dropdowns
2. Selects their name (e.g., "Kaif") and a week (e.g., "Week of 11/7/25 - 11/14/25")
3. Navigates to `/schedule?userId=1&weekId=5`
4. Page loads:
   - Fetches all schedules for week 5 (left side heatmap)
   - Fetches Kaif's schedule for week 5 (right side editable grid)
   - If Kaif's schedule doesn't exist, creates empty schedule in DB
5. Kaif clicks and drags on right-side grid to mark availability
6. On mouse release, PATCH request updates database
7. Left-side heatmap re-fetches and updates to reflect changes
8. User can continue editing or navigate back to landing page

### Grid Interaction Specifications
- **Selection Mode:** Click-and-drag to paint blocks
- **Deselection Mode:** Click-and-drag over already-selected blocks to unpaint
- **Visual Feedback:** Immediate UI update before API response (optimistic update)
- **Error Handling:** If PATCH fails, revert UI and show error toast

## Heatmap Color Scale

| # of Users Available | Color (Tailwind) | Hex Example |
|---------------------|------------------|-------------|
| 0                   | `bg-white`       | #FFFFFF     |
| 1                   | `bg-green-100`   | #DCFCE7     |
| 2                   | `bg-green-200`   | #BBF7D0     |
| 3                   | `bg-green-300`   | #86EFAC     |
| 4                   | `bg-green-400`   | #4ADE80     |
| 5                   | `bg-green-500`   | #22C55E     |
| 6                   | `bg-green-600`   | #16A34A     |

## Data Seeding

### Seed Script Requirements
Create a script (`prisma/seed.ts`) to populate:

1. **Users Table:**
   - Kaif
   - Aditya
   - Samarth
   - Hritesh
   - Sai
   - Jayani

2. **Weeks Table:**
   - Generate weeks from current date through December 31st of next year
   - Each week: Monday start date, Sunday end date
   - Title format: "Week of MM/DD/YY - MM/DD/YY"

3. **Schedules Table:**
   - Pre-create empty schedules for all user/week combinations (optional, or create on-demand in API)

## File Structure

```
genesis2meet/
├── app/
│   ├── page.tsx                    # Landing page (dropdowns)
│   ├── schedule/
│   │   └── page.tsx                # Grid view
│   ├── api/
│   │   ├── schedule/
│   │   │   └── route.ts            # GET single, PATCH update
│   │   ├── schedules/
│   │   │   └── week/
│   │   │       └── route.ts        # GET all for week
│   │   ├── users/
│   │   │   └── route.ts            # GET all users
│   │   └── weeks/
│   │       └── route.ts            # GET all weeks
├── components/
│   ├── UserWeekSelector.tsx        # Dropdown component
│   ├── HeatmapGrid.tsx             # Left-side read-only grid
│   ├── EditableGrid.tsx            # Right-side editable grid
│   └── TimeBlockTooltip.tsx        # Hover tooltip for heatmap
├── lib/
│   ├── prisma.ts                   # Prisma client singleton
│   ├── timezoneUtils.ts            # Timezone conversion helpers (PST ↔ Local)
│   └── utils.ts                    # General helper functions
├── prisma/
│   ├── schema.prisma               # Database schema
│   └── seed.ts                     # Seed script
├── public/
├── .env.local                      # Environment variables (DATABASE_URL)
├── package.json
├── tsconfig.json
├── tailwind.config.ts
└── next.config.js
```

## Edge Cases & Behaviors

1. **No Schedule Exists:** Create empty schedule record on first load
2. **Concurrent Edits:** Last write wins (no conflict resolution needed for MVP)
3. **Invalid User/Week:** Redirect to landing page with error message
4. **Network Failure on PATCH:** Revert UI, show retry button
5. **Empty Weeks:** If no users have marked availability, heatmap shows all white

## Performance Considerations

- **Lazy Loading:** Only fetch schedules for selected week (not all weeks)
- **Debouncing:** Optional debounce on drag events to reduce API calls (or single call on mouse release)
- **Indexing:** Database indexes on `userId` and `weekId` in Schedules table
- **Caching:** Consider SWR or React Query for client-side caching of schedules

## Future Enhancements (Out of Scope for MVP)

- Export to Google Calendar
- Optimal meeting time suggestions (algorithm to find best overlap)
- Mobile-responsive touch interactions
- Keyboard navigation
- Dark mode
- User avatars
- Comments/notes on time blocks
- Email notifications on schedule changes
- Multi-week view

## Timeline Estimate

| Phase | Tasks | Estimated Time |
|-------|-------|----------------|
| Setup | Next.js project, Vercel Postgres, Prisma schema | 1 hour |
| Database | Schema definition, migrations, seed script | 1 hour |
| API Routes | 5 endpoints (GET users/weeks, schedule CRUD) | 2 hours |
| Landing Page | Dropdowns, navigation | 1 hour |
| Grid UI | Heatmap + editable grid components | 4-5 hours |
| Integration | Connect API to UI, state management | 2 hours |
| Testing | Manual testing, bug fixes | 1-2 hours |
| Deployment | Deploy to Vercel, database setup | 0.5 hours |
| **Total** | | **12-14 hours** |

## Success Metrics

- All 6 users can independently mark availability
- Heatmap accurately reflects overlapping schedules in real-time
- Zero auth friction (dropdown selection works seamlessly)
- Fast load times (<2s for grid view)
- Vercel free tier sufficient for team of 6

---

**Document Version:** 1.1
**Last Updated:** November 1, 2025
**Author:** Claude + Kaif
**Changelog:**
- v1.1: Added timezone handling section (PST storage, local display with browser detection)
- v1.0: Initial design document
