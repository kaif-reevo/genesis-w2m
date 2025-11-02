'use client';

import { useState, useCallback, useRef, useEffect, memo } from 'react';
import { TimeBlock, getShortDayNames, isBlockSelected } from '@/lib/timezoneUtils';
import { debounce } from '@/lib/utils';

interface EditableGridProps {
  schedule: TimeBlock[];
  userName: string;
  timeLabels: string[];
  onScheduleChange: (newSchedule: TimeBlock[]) => void;
}

function EditableGrid({
  schedule,
  userName,
  timeLabels,
  onScheduleChange,
}: EditableGridProps) {
  const [localSchedule, setLocalSchedule] = useState<TimeBlock[]>(schedule);
  const [isDragging, setIsDragging] = useState(false);
  const [dragMode, setDragMode] = useState<'select' | 'deselect'>('select');
  const gridRef = useRef<HTMLDivElement>(null);

  const dayNames = getShortDayNames();
  const BLOCKS_PER_DAY = 96;

  // Debounced save function - only saves after user stops dragging for 500ms
  const debouncedSave = useRef(
    debounce((schedule: TimeBlock[]) => {
      onScheduleChange(schedule);
    }, 500)
  ).current;

  // Sync with prop changes
  useEffect(() => {
    setLocalSchedule(schedule);
  }, [schedule]);

  const handleBlockToggle = useCallback(
    (dayIndex: number, timeBlockIndex: number, mode?: 'select' | 'deselect') => {
      setLocalSchedule((prev) => {
        const isSelected = isBlockSelected(prev, dayIndex, timeBlockIndex);
        const shouldSelect = mode === 'select' || (mode === undefined && !isSelected);

        if (shouldSelect && !isSelected) {
          // Add block
          return [...prev, { dayIndex, timeBlockIndex }];
        } else if (!shouldSelect && isSelected) {
          // Remove block
          return prev.filter(
            (block) =>
              !(block.dayIndex === dayIndex && block.timeBlockIndex === timeBlockIndex)
          );
        }

        return prev;
      });
    },
    []
  );

  const handleMouseDown = useCallback(
    (dayIndex: number, timeBlockIndex: number) => {
      const isSelected = isBlockSelected(localSchedule, dayIndex, timeBlockIndex);
      const mode = isSelected ? 'deselect' : 'select';

      setIsDragging(true);
      setDragMode(mode);
      handleBlockToggle(dayIndex, timeBlockIndex, mode);
    },
    [localSchedule, handleBlockToggle]
  );

  const handleMouseEnter = useCallback(
    (dayIndex: number, timeBlockIndex: number) => {
      if (isDragging) {
        handleBlockToggle(dayIndex, timeBlockIndex, dragMode);
      }
    },
    [isDragging, dragMode, handleBlockToggle]
  );

  const handleMouseUp = useCallback(() => {
    if (isDragging) {
      setIsDragging(false);
      // Trigger debounced save
      debouncedSave(localSchedule);
    }
  }, [isDragging, localSchedule, debouncedSave]);

  // Handle mouse up outside grid
  useEffect(() => {
    const handleGlobalMouseUp = () => {
      if (isDragging) {
        handleMouseUp();
      }
    };

    document.addEventListener('mouseup', handleGlobalMouseUp);
    return () => {
      document.removeEventListener('mouseup', handleGlobalMouseUp);
    };
  }, [isDragging, handleMouseUp]);

  return (
    <div className="flex flex-col h-full">
      <h2 className="text-xl font-bold mb-4 text-amber-100">
        Your Availability ({userName})
      </h2>

      <div
        ref={gridRef}
        className="flex-1 overflow-auto border border-emerald-900/50 rounded-lg bg-stone-900/50"
        onMouseLeave={handleMouseUp}
      >
        <div className="inline-block min-w-full select-none">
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

            const showTimeLabel = timeBlockIndex % 4 === 0;

            return (
              <div key={timeBlockIndex} className="flex border-b border-emerald-900/30">
                {/* Time label */}
                <div className="w-20 flex-shrink-0 border-r border-emerald-900/50 text-xs text-right pr-2 py-1 bg-stone-800 text-emerald-200/70">
                  {showTimeLabel ? timeLabels[timeBlockIndex] : ''}
                </div>

                {/* Day columns - Each cell represents 30 minutes (2x 15-min blocks) */}
                {dayNames.map((_, dayIndex) => {
                  // Check if either of the two 15-min blocks is selected
                  const block1Selected = isBlockSelected(
                    localSchedule,
                    dayIndex,
                    timeBlockIndex
                  );
                  const block2Selected = isBlockSelected(
                    localSchedule,
                    dayIndex,
                    timeBlockIndex + 1
                  );
                  const isSelected = block1Selected || block2Selected;

                  return (
                    <div
                      key={dayIndex}
                      className="flex-1 min-w-[80px] h-6 border-r border-emerald-900/30 last:border-r-0 cursor-pointer transition-colors"
                      style={{
                        backgroundColor: isSelected ? '#047857' : '#1c191780',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = isSelected ? '#059669' : '#04785740';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = isSelected ? '#047857' : '#1c191780';
                      }}
                      onMouseDown={() => {
                        // Determine mode based on current selection
                        const mode = isSelected ? 'deselect' : 'select';

                        setIsDragging(true);
                        setDragMode(mode);

                        // Toggle both 15-min blocks in this 30-min window
                        handleBlockToggle(dayIndex, timeBlockIndex, mode);
                        handleBlockToggle(dayIndex, timeBlockIndex + 1, mode);
                      }}
                      onMouseEnter={() => {
                        // When dragging over a 30-min cell, toggle both 15-min blocks
                        if (isDragging) {
                          handleBlockToggle(dayIndex, timeBlockIndex, dragMode);
                          handleBlockToggle(dayIndex, timeBlockIndex + 1, dragMode);
                        }
                      }}
                    />
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-4 text-sm text-emerald-200/70">
        <p>Click and drag to select your available times (30-minute blocks). Drag over selected blocks to deselect.</p>
        <p className="mt-1">Changes are saved automatically.</p>
      </div>
    </div>
  );
}

export default memo(EditableGrid);
