/**
 * Timezone utility functions for Genesis2Meet
 * All time blocks are stored in PST (UTC-8) in the database
 * These utilities handle conversion between PST and user's local timezone
 */

export const BLOCKS_PER_DAY = 96; // 24 hours * 4 blocks per hour (15-min blocks)
export const MINUTES_PER_BLOCK = 15;
export const PST_TIMEZONE = 'America/Los_Angeles';

export interface TimeBlock {
  dayIndex: number; // 0 (Monday) to 6 (Sunday)
  timeBlockIndex: number; // 0 to 95
}

/**
 * Get the user's timezone from the browser
 */
export function getUserTimezone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

/**
 * Convert a PST time block index to a time string in the user's local timezone
 * @param timeBlockIndex - Index from 0-95 representing 15-min blocks in PST
 * @param weekStartDate - The Monday date of the week (in PST)
 * @param dayIndex - Day of week (0-6, Monday-Sunday)
 * @param userTimezone - User's timezone (defaults to browser timezone)
 * @returns Time string in user's timezone (e.g., "9:00 AM")
 */
export function convertPSTBlockToLocalTime(
  timeBlockIndex: number,
  weekStartDate: Date,
  dayIndex: number,
  userTimezone: string = getUserTimezone()
): string {
  // Calculate PST date/time
  const pstDate = new Date(weekStartDate);
  pstDate.setDate(pstDate.getDate() + dayIndex);

  const hours = Math.floor(timeBlockIndex / 4);
  const minutes = (timeBlockIndex % 4) * MINUTES_PER_BLOCK;

  // Create date in PST
  const pstTimeString = `${pstDate.getFullYear()}-${String(pstDate.getMonth() + 1).padStart(2, '0')}-${String(pstDate.getDate()).padStart(2, '0')}T${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:00`;

  // Parse as PST time
  const pstTime = new Date(pstTimeString + '-08:00'); // PST offset

  // Format in user's timezone
  return pstTime.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: userTimezone,
  });
}

/**
 * Convert local time selection to PST time block
 * @param localDate - Date/time in user's local timezone
 * @param weekStartDate - The Monday date of the week (in PST)
 * @returns TimeBlock object with dayIndex and timeBlockIndex in PST
 */
export function convertLocalTimeToPSTBlock(
  localDate: Date,
  weekStartDate: Date
): TimeBlock {
  // Convert to PST
  const pstTimeString = localDate.toLocaleString('en-US', {
    timeZone: PST_TIMEZONE,
  });
  const pstDate = new Date(pstTimeString);

  // Calculate day index (0-6, Monday-Sunday)
  const weekStart = new Date(weekStartDate);
  const daysDiff = Math.floor((pstDate.getTime() - weekStart.getTime()) / (1000 * 60 * 60 * 24));
  const dayIndex = Math.max(0, Math.min(6, daysDiff));

  // Calculate time block index (0-95)
  const hours = pstDate.getHours();
  const minutes = pstDate.getMinutes();
  const timeBlockIndex = Math.floor((hours * 60 + minutes) / MINUTES_PER_BLOCK);

  return {
    dayIndex,
    timeBlockIndex: Math.max(0, Math.min(95, timeBlockIndex)),
  };
}

/**
 * Generate time labels for the Y-axis of the grid
 * Returns array of 96 time strings in user's timezone
 */
export function getTimeLabels(
  weekStartDate: Date,
  userTimezone: string = getUserTimezone()
): string[] {
  const labels: string[] = [];

  for (let i = 0; i < BLOCKS_PER_DAY; i++) {
    // Only show labels on the hour (every 4th block)
    if (i % 4 === 0) {
      labels.push(convertPSTBlockToLocalTime(i, weekStartDate, 0, userTimezone));
    } else {
      labels.push(''); // Empty label for 15, 30, 45 minute marks
    }
  }

  return labels;
}

/**
 * Get day names for the X-axis (always Monday-Sunday)
 */
export function getDayNames(): string[] {
  return ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
}

/**
 * Get short day names for compact display
 */
export function getShortDayNames(): string[] {
  return ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
}

/**
 * Check if a time block is selected in the schedule
 */
export function isBlockSelected(
  schedule: TimeBlock[],
  dayIndex: number,
  timeBlockIndex: number
): boolean {
  return schedule.some(
    (block) => block.dayIndex === dayIndex && block.timeBlockIndex === timeBlockIndex
  );
}

/**
 * Add a time block to the schedule (immutable)
 */
export function addBlock(schedule: TimeBlock[], block: TimeBlock): TimeBlock[] {
  if (isBlockSelected(schedule, block.dayIndex, block.timeBlockIndex)) {
    return schedule; // Already selected
  }
  return [...schedule, block];
}

/**
 * Remove a time block from the schedule (immutable)
 */
export function removeBlock(schedule: TimeBlock[], block: TimeBlock): TimeBlock[] {
  return schedule.filter(
    (b) => !(b.dayIndex === block.dayIndex && b.timeBlockIndex === block.timeBlockIndex)
  );
}

/**
 * Toggle a time block in the schedule (immutable)
 */
export function toggleBlock(schedule: TimeBlock[], block: TimeBlock): TimeBlock[] {
  if (isBlockSelected(schedule, block.dayIndex, block.timeBlockIndex)) {
    return removeBlock(schedule, block);
  }
  return addBlock(schedule, block);
}

/**
 * Get timezone abbreviation for display
 */
export function getTimezoneAbbreviation(timezone: string = getUserTimezone()): string {
  const date = new Date();
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    timeZoneName: 'short',
  });

  const parts = formatter.formatToParts(date);
  const timeZonePart = parts.find((part) => part.type === 'timeZoneName');

  return timeZonePart?.value || timezone;
}
