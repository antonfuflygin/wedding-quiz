'use client';

import { useAdminSessionStore } from '../model/useAdminSessionStore';
import { ScoreInput } from './ScoreInput';

export function SummarySection() {
  const summary = useAdminSessionStore((s) => s.summary);

  if (!summary) return null;

  return (
    <section className="bg-white rounded-xl shadow border border-primary-100 p-4 md:p-6">
      <h2 className="font-semibold text-base sm:text-lg mb-4">Итоговая сводка</h2>
      <div className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-gray-500 mb-4">
        <span>Участников: {summary.players.length}</span>
        <span>Раундов: {summary.rounds.length}</span>
        <span>Вопросов: {summary.questions.length}</span>
        <span>Ответов: {summary.answers.length}</span>
      </div>
      <div className="md:hidden space-y-3">
        {summary.answers.map((a) => {
          const player = summary.players.find((p) => p.id === a.playerId);
          const question = summary.questions.find((q) => q.id === a.questionId);
          return (
            <div key={a.id} className="border border-stone-200 rounded-lg p-3 bg-stone-50">
              <div className="flex items-start justify-between gap-3">
                <p className="font-medium text-sm text-stone-900">{player?.username}</p>
                <ScoreInput
                  key={`${a.id}-${a.score ?? 'null'}`}
                  answerId={a.id}
                  initialScore={a.score}
                />
              </div>
              <p className="text-xs text-stone-500 mt-1 break-words">{question?.text}</p>
              <p className="text-sm text-stone-700 mt-2 break-words">{a.answerText}</p>
            </div>
          );
        })}
      </div>
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left text-gray-500">
              <th className="pb-2 pr-4">Игрок</th>
              <th className="pb-2 pr-4">Вопрос</th>
              <th className="pb-2 pr-4">Ответ</th>
              <th className="pb-2 w-24">Баллы</th>
            </tr>
          </thead>
          <tbody>
            {summary.answers.map((a) => {
              const player = summary.players.find((p) => p.id === a.playerId);
              const question = summary.questions.find((q) => q.id === a.questionId);
              return (
                <tr key={a.id} className="border-b last:border-0">
                  <td className="py-2 pr-4">{player?.username}</td>
                  <td className="py-2 pr-4">{question?.text}</td>
                  <td className="py-2 pr-4">{a.answerText}</td>
                  <td className="py-2">
                    <ScoreInput
                      key={`${a.id}-${a.score ?? 'null'}`}
                      answerId={a.id}
                      initialScore={a.score}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
