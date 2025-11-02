'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

interface User {
  id: number;
  name: string;
}

interface Week {
  id: number;
  title: string;
  startDate: string;
  endDate: string;
}

interface UserWeekSelectorProps {
  users: User[];
  weeks: Week[];
}

export default function UserWeekSelector({ users, weeks }: UserWeekSelectorProps) {
  const router = useRouter();
  const [selectedUserId, setSelectedUserId] = useState<string>('');
  const [selectedWeekId, setSelectedWeekId] = useState<string>('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedUserId || !selectedWeekId) {
      alert('Please select both a user and a week');
      return;
    }

    router.push(`/schedule?userId=${selectedUserId}&weekId=${selectedWeekId}`);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-stone-900 via-emerald-950 to-stone-950 p-4">
      <div className="bg-stone-800/90 backdrop-blur-sm rounded-2xl shadow-2xl p-8 w-full max-w-lg border border-emerald-900/50">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-amber-100 mb-2">Genesis2Meet</h1>
          <p className="text-emerald-200/80">Coordinate your team's availability</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* User Selection */}
          <div>
            <label
              htmlFor="user"
              className="block text-sm font-medium text-amber-100 mb-2"
            >
              Who are you?
            </label>
            <select
              id="user"
              value={selectedUserId}
              onChange={(e) => setSelectedUserId(e.target.value)}
              className="w-full px-4 py-3 border border-emerald-800 bg-stone-900/80 text-amber-50 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 outline-none transition-all"
              required
            >
              <option value="" className="bg-stone-900 text-stone-400">Select your name...</option>
              {users.map((user) => (
                <option key={user.id} value={user.id} className="bg-stone-900 text-amber-50">
                  {user.name}
                </option>
              ))}
            </select>
          </div>

          {/* Week Selection */}
          <div>
            <label
              htmlFor="week"
              className="block text-sm font-medium text-amber-100 mb-2"
            >
              Which week?
            </label>
            <select
              id="week"
              value={selectedWeekId}
              onChange={(e) => setSelectedWeekId(e.target.value)}
              className="w-full px-4 py-3 border border-emerald-800 bg-stone-900/80 text-amber-50 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 outline-none transition-all"
              required
            >
              <option value="" className="bg-stone-900 text-stone-400">Select a week...</option>
              {weeks.map((week) => (
                <option key={week.id} value={week.id} className="bg-stone-900 text-amber-50">
                  {week.title}
                </option>
              ))}
            </select>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            className="w-full bg-gradient-to-r from-emerald-700 to-emerald-800 hover:from-emerald-600 hover:to-emerald-700 text-amber-50 font-semibold py-3 px-6 rounded-lg transition-all duration-200 shadow-lg hover:shadow-emerald-900/50"
          >
            View Schedule
          </button>
        </form>

        <div className="mt-6 text-center text-sm text-emerald-200/60">
          <p>Select your name and week to view and edit your availability</p>
        </div>
      </div>
    </div>
  );
}
