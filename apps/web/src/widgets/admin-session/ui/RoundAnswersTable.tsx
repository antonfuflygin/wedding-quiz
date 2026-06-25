'use client';

import type { RoundWithQuestions } from '@wedding-quiz/shared';
import { useAdminSessionStore } from '../model/useAdminSessionStore';
import { ScoreInput } from './ScoreInput';

interface RoundAnswersTableProps {
  round: RoundWithQuestions;
}

export function RoundAnswersTable({ round }: RoundAnswersTableProps) {
  const summary = useAdminSessionStore((s) => s.roundSummaries[round.id]);
  const rows = summary?.rows ?? [];
  const hasMultipleQuestions = round.questions.length > 1;

  return (
    <div className="border-t border-stone-200 bg-white px-3 sm:px-4 py-3 sm:py-4">
      <h4 className="text-sm font-medium text-stone-700 mb-3">Ответы</h4>
      {rows.length === 0 ? (
        <p className="text-gray-400 text-sm">Ответов пока нет</p>
      ) : (
        <>
          <div className="md:hidden space-y-3">
            {rows.map((row) => (
              <div key={row.answer.id} className="border border-stone-200 rounded-lg p-3 bg-stone-50">
                <div className="flex items-start justify-between gap-3">
                  <p className="font-medium text-sm text-stone-900">{row.player.username}</p>
                  <ScoreInput
                    key={`${row.answer.id}-${row.answer.score ?? 'null'}`}
                    answerId={row.answer.id}
                    initialScore={row.answer.score}
                  />
                </div>
                {hasMultipleQuestions && (
                  <p className="text-xs text-stone-500 mt-1 break-words">{row.questionText}</p>
                )}
                <p className="text-sm text-stone-700 mt-2 break-words">{row.answer.answerText}</p>
              </div>
            ))}
          </div>
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-gray-500">
                  <th className="pb-2 pr-4">Игрок</th>
                  {hasMultipleQuestions && <th className="pb-2 pr-4">Вопрос</th>}
                  <th className="pb-2 pr-4">Ответ</th>
                  <th className="pb-2 w-24">Баллы</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.answer.id} className="border-b last:border-0">
                    <td className="py-2 pr-4 font-medium">{row.player.username}</td>
                    {hasMultipleQuestions && (
                      <td className="py-2 pr-4 text-stone-600">{row.questionText}</td>
                    )}
                    <td className="py-2 pr-4 break-words">{row.answer.answerText}</td>
                    <td className="py-2">
                      <ScoreInput
                        key={`${row.answer.id}-${row.answer.score ?? 'null'}`}
                        answerId={row.answer.id}
                        initialScore={row.answer.score}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
