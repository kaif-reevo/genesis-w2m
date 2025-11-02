import { type ClassValue, clsx } from 'clsx';

/**
 * Utility function for merging class names
 * Useful for conditional Tailwind classes
 */
export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

/**
 * Format a date to "Week of MM/DD/YY - MM/DD/YY" format
 */
export function formatWeekTitle(startDate: Date, endDate: Date): string {
  const formatDate = (date: Date) => {
    const month = date.getMonth() + 1;
    const day = date.getDate();
    const year = String(date.getFullYear()).slice(-2);
    return `${month}/${day}/${year}`;
  };

  return `Week of ${formatDate(startDate)} - ${formatDate(endDate)}`;
}

/**
 * Get the Monday of a given week
 */
export function getMonday(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Adjust when day is Sunday
  return new Date(d.setDate(diff));
}

/**
 * Get the Sunday of a given week
 */
export function getSunday(date: Date): Date {
  const monday = getMonday(date);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  return sunday;
}

/**
 * Generate all weeks from start date to end date
 * Returns array of {startDate, endDate, title}
 */
export function generateWeeks(startDate: Date, endDate: Date) {
  const weeks: { startDate: Date; endDate: Date; title: string }[] = [];
  let currentDate = getMonday(startDate);

  while (currentDate <= endDate) {
    const weekStart = new Date(currentDate);
    const weekEnd = getSunday(currentDate);

    weeks.push({
      startDate: weekStart,
      endDate: weekEnd,
      title: formatWeekTitle(weekStart, weekEnd),
    });

    // Move to next week
    currentDate.setDate(currentDate.getDate() + 7);
  }

  return weeks;
}

/**
 * Generate weeks from now through end of next year
 */
export function generateWeeksThroughNextYear(): { startDate: Date; endDate: Date; title: string }[] {
  const now = new Date();
  const endOfNextYear = new Date(now.getFullYear() + 1, 11, 31); // Dec 31 of next year
  return generateWeeks(now, endOfNextYear);
}

/**
 * Debounce function for reducing API calls
 */
export function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout | null = null;

  return (...args: Parameters<T>) => {
    if (timeout) clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
}

/**
 * Get background color for heatmap based on number of users available
 * Returns hex color value for inline styling (more reliable than Tailwind classes)
 */
export function getHeatmapColor(userCount: number): string {
  const colorMap: Record<number, string> = {
    0: '#1c1917', // stone-900
    1: '#047857', // emerald-700
    2: '#059669', // emerald-600
    3: '#10b981', // emerald-500
    4: '#34d399', // emerald-400
    5: '#6ee7b7', // emerald-300
    6: '#a7f3d0', // emerald-200
  };

  return colorMap[Math.min(6, Math.max(0, userCount))] || colorMap[0];
}

/**
 * Safe JSON parse with fallback
 */
export function safeJSONParse<T>(json: string | null, fallback: T): T {
  if (!json) return fallback;
  try {
    return JSON.parse(json) as T;
  } catch {
    return fallback;
  }
}
