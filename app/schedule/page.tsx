'use client';

import { useEffect, useState, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import HeatmapGrid from '@/components/HeatmapGrid';
import EditableGrid from '@/components/EditableGrid';
import { TimeBlock, getTimeLabels, getUserTimezone, getTimezoneAbbreviation } from '@/lib/timezoneUtils';

interface Schedule {
  id: number;
  userId: number;
  weekId: number;
  selectedSchedule: TimeBlock[];
  user: { name: string };
  week: { title: string; startDate: string; endDate: string };
}

interface ScheduleWithUser {
  userId: number;
  userName: string;
  selectedSchedule: TimeBlock[];
}

export default function SchedulePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const userId = searchParams.get('userId');
  const weekId = searchParams.get('weekId');

  const [userSchedule, setUserSchedule] = useState<Schedule | null>(null);
  const [allSchedules, setAllSchedules] = useState<ScheduleWithUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [timeLabels, setTimeLabels] = useState<string[]>([]);
  const [timezone, setTimezone] = useState<string>('');

  // Validate params
  useEffect(() => {
    if (!userId || !weekId) {
      router.push('/');
    }
  }, [userId, weekId, router]);

  // Fetch user schedule and all schedules
  useEffect(() => {
    if (!userId || !weekId) return;

    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);

        // Fetch both APIs in parallel for faster loading
        const [userRes, allRes] = await Promise.all([
          fetch(`/api/schedule?userId=${userId}&weekId=${weekId}`),
          fetch(`/api/schedules/week?weekId=${weekId}`),
        ]);

        if (!userRes.ok) throw new Error('Failed to fetch user schedule');
        if (!allRes.ok) throw new Error('Failed to fetch all schedules');

        const [userData, allData] = await Promise.all([
          userRes.json(),
          allRes.json(),
        ]);

        setUserSchedule(userData.schedule);
        setAllSchedules(allData.schedules);

        // Generate time labels based on user's timezone and week start date
        const userTz = getUserTimezone();
        setTimezone(userTz);

        const weekStartDate = new Date(userData.schedule.week.startDate);
        const labels = getTimeLabels(weekStartDate, userTz);
        setTimeLabels(labels);

        setLoading(false);
      } catch (err) {
        console.error('Error fetching data:', err);
        setError(err instanceof Error ? err.message : 'An error occurred');
        setLoading(false);
      }
    };

    fetchData();
  }, [userId, weekId]);

  const handleScheduleChange = useCallback(
    async (newSchedule: TimeBlock[]) => {
      if (!userId || !weekId) return;

      // Optimistic update: Update UI immediately
      setUserSchedule((prev) =>
        prev ? { ...prev, selectedSchedule: newSchedule } : null
      );

      // Update heatmap optimistically
      setAllSchedules((prev) =>
        prev.map((schedule) =>
          schedule.userId === parseInt(userId)
            ? { ...schedule, selectedSchedule: newSchedule }
            : schedule
        )
      );

      try {
        setSaving(true);

        const res = await fetch('/api/schedule', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId: parseInt(userId),
            weekId: parseInt(weekId),
            selectedSchedule: newSchedule,
          }),
        });

        if (!res.ok) throw new Error('Failed to save schedule');

        // Refresh all schedules from server to ensure consistency
        const allRes = await fetch(`/api/schedules/week?weekId=${weekId}`);
        if (allRes.ok) {
          const allData = await allRes.json();
          setAllSchedules(allData.schedules);
        }

        setSaving(false);
      } catch (err) {
        console.error('Error saving schedule:', err);
        alert('Failed to save schedule. Please try again.');
        setSaving(false);

        // Revert optimistic update on error
        const allRes = await fetch(`/api/schedules/week?weekId=${weekId}`);
        if (allRes.ok) {
          const allData = await allRes.json();
          setAllSchedules(allData.schedules);
        }
      }
    },
    [userId, weekId]
  );

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-stone-900 via-emerald-950 to-stone-950">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-emerald-600 mx-auto mb-4"></div>
          <p className="text-amber-100">Loading schedule...</p>
        </div>
      </div>
    );
  }

  if (error || !userSchedule) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-stone-900 via-emerald-950 to-stone-950">
        <div className="bg-stone-800/90 p-8 rounded-lg shadow-md text-center border border-emerald-900/50">
          <p className="text-red-400 mb-4">{error || 'Failed to load schedule'}</p>
          <button
            onClick={() => router.push('/')}
            className="bg-emerald-700 hover:bg-emerald-600 text-amber-50 px-6 py-2 rounded-lg transition-colors"
          >
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  const tzAbbr = getTimezoneAbbreviation(timezone);

  return (
    <div className="min-h-screen bg-gradient-to-br from-stone-900 via-emerald-950 to-stone-950 p-6">
      {/* Header */}
      <div className="max-w-[2000px] mx-auto mb-6">
        <div className="bg-stone-800/90 backdrop-blur-sm rounded-lg shadow-md p-4 flex items-center justify-between border border-emerald-900/50">
          <div>
            <h1 className="text-2xl font-bold text-amber-100">
              {userSchedule.week.title}
            </h1>
            <p className="text-sm text-emerald-200/80 mt-1">
              Times shown in {tzAbbr}
              {saving && <span className="ml-3 text-emerald-400">Saving...</span>}
            </p>
          </div>
          <button
            onClick={() => router.push('/')}
            className="bg-stone-700/80 hover:bg-stone-600 text-amber-100 px-6 py-2 rounded-lg transition-colors border border-emerald-900/30"
          >
            Back to Home
          </button>
        </div>
      </div>

      {/* Grid Layout */}
      <div className="max-w-[2000px] mx-auto grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Left: Heatmap */}
        <div className="bg-stone-800/90 backdrop-blur-sm rounded-lg shadow-md p-6 border border-emerald-900/50">
          <HeatmapGrid schedules={allSchedules} timeLabels={timeLabels} />
        </div>

        {/* Right: Editable Grid */}
        <div className="bg-stone-800/90 backdrop-blur-sm rounded-lg shadow-md p-6 border border-emerald-900/50">
          <EditableGrid
            schedule={userSchedule.selectedSchedule}
            userName={userSchedule.user.name}
            timeLabels={timeLabels}
            onScheduleChange={handleScheduleChange}
          />
        </div>
      </div>
    </div>
  );
}
