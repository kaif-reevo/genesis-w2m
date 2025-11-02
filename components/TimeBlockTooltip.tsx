'use client';

import { useEffect, useState } from 'react';

interface TimeBlockTooltipProps {
  visible: boolean;
  x: number;
  y: number;
  userNames: string[];
}

export default function TimeBlockTooltip({
  visible,
  x,
  y,
  userNames,
}: TimeBlockTooltipProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted || !visible || userNames.length === 0) {
    return null;
  }

  return (
    <div
      className="fixed z-50 bg-stone-900 border border-emerald-700/50 text-amber-50 text-sm rounded-lg shadow-lg p-2 pointer-events-none"
      style={{
        left: `${x - 15}px`,
        top: `${y - 135}px`,
      }}
    >
      <div className="font-semibold mb-1 text-emerald-300">
        {userNames.length} {userNames.length === 1 ? 'person' : 'people'} available:
      </div>
      <ul className="space-y-0.5">
        {userNames.map((name, idx) => (
          <li key={idx}>• {name}</li>
        ))}
      </ul>
    </div>
  );
}
