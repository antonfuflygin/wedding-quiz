'use client';

import { useShallow } from 'zustand/react/shallow';
import { useAdminSessionStore } from '../model/useAdminSessionStore';

export function SessionHeader() {
  const { slug, sessionStatus, currentRound } = useAdminSessionStore(
    useShallow((s) => ({
      slug: s.slug,
      sessionStatus: s.sessionStatus,
      currentRound: s.currentRound,
    })),
  );

  const statusLabel =
    sessionStatus === 'WAITING' ? 'Ожидание' : sessionStatus === 'ACTIVE' ? 'Активна' : '';
  const statusBadgeClass =
    sessionStatus === 'ACTIVE'
      ? 'bg-green-100 text-green-800'
      : 'bg-stone-100 text-stone-700';

  return (
    <header className="sticky top-0 z-40 -mx-3 sm:-mx-4 md:mx-0 px-3 sm:px-4 md:px-0 py-3 mb-4 md:mb-8 bg-stone-50/95 backdrop-blur border-b border-stone-200/80 md:static md:bg-transparent md:backdrop-blur-none md:border-0 md:p-0">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-primary-700">
            Управление сессией
          </h1>
          <p className="text-stone-500 mt-1 text-sm truncate">Slug: {slug}</p>
        </div>
        <span
          className={`shrink-0 text-xs font-semibold px-2.5 py-1 rounded-full ${statusBadgeClass}`}
        >
          {statusLabel}
        </span>
      </div>
      {sessionStatus === 'ACTIVE' && currentRound && (
        <p className="text-sm text-stone-600 mt-2 truncate">
          Раунд: <span className="font-medium">{currentRound.title}</span>
        </p>
      )}
    </header>
  );
}
