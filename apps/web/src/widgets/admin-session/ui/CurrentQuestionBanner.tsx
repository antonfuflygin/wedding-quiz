'use client';

import { useShallow } from 'zustand/react/shallow';
import { useAdminSessionStore } from '../model/useAdminSessionStore';

export function CurrentQuestionBanner() {
  const { currentQuestion, remainingSeconds } = useAdminSessionStore(
    useShallow((s) => ({
      currentQuestion: s.currentQuestion,
      remainingSeconds: s.remainingSeconds,
    })),
  );

  if (!currentQuestion) return null;

  return (
    <section className="bg-primary-100 border border-primary-200 rounded-xl p-4 md:p-6 mb-4 md:mb-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:justify-between sm:items-start">
        <div className="min-w-0">
          <p className="text-sm text-primary-700 font-medium mb-1">Текущий вопрос</p>
          <h3 className="text-lg sm:text-xl font-bold text-stone-900 leading-snug">
            {currentQuestion.text}
          </h3>
        </div>
        <div className="text-4xl sm:text-3xl font-mono font-bold text-primary-700 text-center sm:text-right shrink-0">
          {remainingSeconds}с
        </div>
      </div>
    </section>
  );
}
