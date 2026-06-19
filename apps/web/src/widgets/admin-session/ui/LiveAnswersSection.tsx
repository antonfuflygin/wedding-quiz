import type { AnswerRow } from '@/entities/answer';

interface LiveAnswersSectionProps {
  answers: AnswerRow[];
}

export function LiveAnswersSection({ answers }: LiveAnswersSectionProps) {
  return (
    <section className="bg-white rounded-xl shadow border border-primary-100 p-4 md:p-6 mb-4 md:mb-6">
      <h2 className="font-semibold text-base sm:text-lg mb-4">Ответы в реальном времени</h2>
      {answers.length === 0 ? (
        <p className="text-gray-400 text-sm">Ответов пока нет</p>
      ) : (
        <>
          <div className="md:hidden space-y-3">
            {answers.map((row) => (
              <div
                key={row.answer.id}
                className="border border-stone-200 rounded-lg p-3 bg-stone-50"
              >
                <p className="font-medium text-sm text-stone-900">{row.player.username}</p>
                <p className="text-sm text-stone-600 mt-1 break-words">{row.answer.answerText}</p>
              </div>
            ))}
          </div>
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-gray-500">
                  <th className="pb-2 pr-4">Игрок</th>
                  <th className="pb-2">Ответ</th>
                </tr>
              </thead>
              <tbody>
                {answers.map((row) => (
                  <tr key={row.answer.id} className="border-b last:border-0">
                    <td className="py-2 pr-4 font-medium">{row.player.username}</td>
                    <td className="py-2">{row.answer.answerText}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
