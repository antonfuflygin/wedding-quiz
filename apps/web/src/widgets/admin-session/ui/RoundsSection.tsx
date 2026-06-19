'use client';

import { useShallow } from 'zustand/react/shallow';
import { useAdminSessionStore } from '../model/useAdminSessionStore';
import { RoundCard } from './RoundCard';

export function RoundsSection() {
  const { rounds, sessionStatus, editor, loading, setEditorField, addRound } =
    useAdminSessionStore(
      useShallow((s) => ({
        rounds: s.rounds,
        sessionStatus: s.sessionStatus,
        editor: s.editor,
        loading: s.loading,
        setEditorField: s.setEditorField,
        addRound: s.addRound,
      })),
    );

  return (
    <section className="bg-white rounded-xl shadow border border-primary-100 p-4 md:p-6 mb-4 md:mb-6">
      <h2 className="font-semibold text-base sm:text-lg mb-1">Раунды и вопросы</h2>
      <p className="text-sm text-stone-500 mb-4">
        Общий банк для всех сессий. Раунды запускаются вручную во время квиза.
      </p>

      {sessionStatus !== 'ACTIVE' && (
        <form onSubmit={addRound} className="flex flex-col gap-2 mb-6">
          <input
            value={editor.roundTitle}
            onChange={(e) => setEditorField('roundTitle', e.target.value)}
            placeholder="Название раунда"
            className="w-full border rounded-lg px-4 py-3"
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full sm:w-auto sm:self-start bg-primary-500 text-white px-4 py-3 rounded-lg hover:bg-primary-600 disabled:opacity-50 font-medium min-h-11"
          >
            Добавить раунд
          </button>
        </form>
      )}

      <div className="space-y-4 md:space-y-6">
        {rounds.length === 0 ? (
          <p className="text-gray-400 text-sm">Раундов пока нет</p>
        ) : (
          rounds.map((round) => <RoundCard key={round.id} round={round} />)
        )}
      </div>
    </section>
  );
}
