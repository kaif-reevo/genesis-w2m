'use client';

import { useState, useCallback, memo } from 'react';
import { TimeBlock, getShortDayNames, isBlockSelected } from '@/lib/timezoneUtils';
import { getHeatmapColor } from '@/lib/utils';
import TimeBlockTooltip from './TimeBlockTooltip';

interface ScheduleWithUser {
  userId: number;
  userName: string;
  selectedSchedule: TimeBlock[];
}

interface HeatmapGridProps {
  schedules: ScheduleWithUser[];
  timeLabels: string[];
}

function HeatmapGrid({ schedules, timeLabels }: HeatmapGridProps) {
  const [tooltip, setTooltip] = useState<{
    visible: boolean;
    x: number;
    y: number;
    userNames: string[];
  }>({
    visible: false,
    x: 0,
    y: 0,
    userNames: [],
  });

  const dayNames = getShortDayNames();
  const BLOCKS_PER_DAY = 96;

  // Calculate how many users are available for each time block
  const getAvailableUsers = useCallback(
    (dayIndex: number, timeBlockIndex: number): string[] => {
      const availableUsers: string[] = [];

      for (const schedule of schedules) {
        if (
          isBlockSelected(
            schedule.selectedSchedule as TimeBlock[],
            dayIndex,
            timeBlockIndex
          )
        ) {
          availableUsers.push(schedule.userName);
        }
      }

      return availableUsers;
    },
    [schedules]
  );

  const handleMouseEnter = useCallback(
    (event: React.MouseEvent, dayIndex: number, timeBlockIndex: number) => {
      const availableUsers = getAvailableUsers(dayIndex, timeBlockIndex);

      if (availableUsers.length > 0) {
        setTooltip({
          visible: true,
          x: event.clientX,
          y: event.clientY,
          userNames: availableUsers,
        });
      }
    },
    [getAvailableUsers]
  );

  const handleMouseMove = useCallback((event: React.MouseEvent) => {
    setTooltip((prev) => {
      if (prev.visible) {
        return {
          ...prev,
          x: event.clientX,
          y: event.clientY,
        };
      }
      return prev;
    });
  }, []);

  const handleMouseLeave = useCallback(() => {
    setTooltip((prev) => ({ ...prev, visible: false }));
  }, []);

  return (
    <div className="flex flex-col h-full">
      <h2 className="text-xl font-bold mb-4 text-amber-100">
        Team Availability (All Users)
      </h2>

      <div className="flex-1 overflow-auto border border-emerald-900/50 rounded-lg bg-stone-900/50">
        <div className="inline-block min-w-full">
          {/* Header row with day names */}
          <div className="flex sticky top-0 bg-stone-800 z-10 border-b border-emerald-900/50">
            <div className="w-20 flex-shrink-0 border-r border-emerald-900/50 bg-stone-800" />
            {dayNames.map((day, idx) => (
              <div
                key={idx}
                className="flex-1 min-w-[80px] text-center font-semibold py-2 text-sm border-r border-emerald-900/50 last:border-r-0 bg-stone-800 text-amber-100"
              >
                {day}
              </div>
            ))}
          </div>

          {/* Grid rows - Display every 2nd block (30-min intervals visually) */}
          {Array.from({ length: BLOCKS_PER_DAY }).map((_, timeBlockIndex) => {
            // Only render every other block (step size of 2)
            if (timeBlockIndex % 2 !== 0) return null;

            const showTimeLabel = timeBlockIndex % 4 === 0; // Show label every hour

            return (
              <div key={timeBlockIndex} className="flex border-b border-emerald-900/30">
                {/* Time label */}
                <div className="w-20 flex-shrink-0 border-r border-emerald-900/50 text-xs text-right pr-2 py-1 bg-stone-800 text-emerald-200/70">
                  {showTimeLabel ? timeLabels[timeBlockIndex] : ''}
                </div>

                {/* Day columns - Show combined availability for this 30-min block */}
                {dayNames.map((_, dayIndex) => {
                  // Check both 15-min blocks in this 30-min window
                  const users1 = getAvailableUsers(dayIndex, timeBlockIndex);
                  const users2 = getAvailableUsers(dayIndex, timeBlockIndex + 1);

                  // Combine and deduplicate users from both blocks
                  const allUsers = Array.from(new Set([...users1, ...users2]));
                  const userCount = allUsers.length;
                  const backgroundColor = getHeatmapColor(userCount);

                  return (
                    <div
                      key={dayIndex}
                      className="flex-1 min-w-[80px] h-6 border-r border-emerald-900/30 last:border-r-0 cursor-default"
                      style={{ backgroundColor }}
                      onMouseEnter={(e) => handleMouseEnter(e, dayIndex, timeBlockIndex)}
                      onMouseMove={handleMouseMove}
                      onMouseLeave={handleMouseLeave}
                    />
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>

      <TimeBlockTooltip
        visible={tooltip.visible}
        x={tooltip.x}
        y={tooltip.y}
        userNames={tooltip.userNames}
      />
    </div>
  );
}

export default memo(HeatmapGrid);
