'use client';

import { useAdminSessionStore } from '../model/useAdminSessionStore';

export function CurrentRoundBanner() {
  const currentRound = useAdminSessionStore((s) => s.currentRound);

  if (!currentRound) return null;

  return (
    <section className="bg-amber-50 border border-amber-200 rounded-xl p-4 md:p-6 mb-4 md:mb-6">
      <p className="text-sm text-amber-800 font-medium mb-1">Текущий раунд</p>
      <h3 className="text-lg sm:text-xl font-bold text-stone-900">{currentRound.title}</h3>
      <p className="text-sm text-stone-500 mt-2">Запустите вопрос из списка ниже</p>
    </section>
  );
}
