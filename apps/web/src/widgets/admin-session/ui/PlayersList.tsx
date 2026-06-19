'use client';

import { useAdminSessionStore } from '../model/useAdminSessionStore';

export function PlayersList() {
  const players = useAdminSessionStore((s) => s.players);

  return (
    <section className="bg-white rounded-xl shadow border border-primary-100 p-4 md:p-6">
      <h2 className="font-semibold text-base sm:text-lg mb-3">Участники ({players.length})</h2>
      {players.length === 0 ? (
        <p className="text-gray-400 text-sm">Пока никто не подключился</p>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {players.map((p) => (
            <li
              key={p.id}
              className="inline-flex items-center gap-1.5 text-sm bg-stone-50 border border-stone-200 rounded-full px-3 py-1.5"
            >
              <span className="w-2 h-2 rounded-full bg-green-400 shrink-0" />
              <span className="truncate max-w-[10rem] sm:max-w-none">{p.username}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
