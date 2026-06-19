'use client';

import type { RoundWithQuestions } from '@wedding-quiz/shared';
import { useShallow } from 'zustand/react/shallow';
import { useAdminSessionStore } from '../model/useAdminSessionStore';
import { IconActionButtons } from './IconActionButtons';
import { QuestionItem } from './QuestionItem';

interface RoundCardProps {
  round: RoundWithQuestions;
}

export function RoundCard({ round }: RoundCardProps) {
  const {
    sessionStatus,
    currentRound,
    currentQuestion,
    editor,
    loading,
    setEditorField,
    handleStartRound,
    handleStartQuestion,
    startEditRound,
    handleDeleteRound,
    saveEditRound,
    cancelEditRound,
    startEditQuestion,
    handleDeleteQuestion,
    saveEditQuestion,
    cancelEditQuestion,
    addQuestion,
    cancelAddQuestion,
  } = useAdminSessionStore(
    useShallow((s) => ({
      sessionStatus: s.sessionStatus,
      currentRound: s.currentRound,
      currentQuestion: s.currentQuestion,
      editor: s.editor,
      loading: s.loading,
      setEditorField: s.setEditorField,
      handleStartRound: s.handleStartRound,
      handleStartQuestion: s.handleStartQuestion,
      startEditRound: s.startEditRound,
      handleDeleteRound: s.handleDeleteRound,
      saveEditRound: s.saveEditRound,
      cancelEditRound: s.cancelEditRound,
      startEditQuestion: s.startEditQuestion,
      handleDeleteQuestion: s.handleDeleteQuestion,
      saveEditQuestion: s.saveEditQuestion,
      cancelEditQuestion: s.cancelEditQuestion,
      addQuestion: s.addQuestion,
      cancelAddQuestion: s.cancelAddQuestion,
    })),
  );

  const isEditingRound = editor.editingRoundId === round.id && sessionStatus !== 'ACTIVE';

  return (
    <div className="border border-primary-100 rounded-xl p-3 sm:p-4">
      <div className="mb-4">
        {isEditingRound ? (
          <div className="flex flex-col gap-2">
            <input
              value={editor.editRoundTitle}
              onChange={(e) => setEditorField('editRoundTitle', e.target.value)}
              className="w-full border rounded-lg px-3 py-3"
            />
            <div className="flex flex-col sm:flex-row gap-2">
              <button
                type="button"
                onClick={() => saveEditRound(round.id)}
                className="flex-1 text-sm bg-primary-500 text-white px-3 py-3 rounded hover:bg-primary-600 min-h-11"
              >
                Сохранить
              </button>
              <button
                type="button"
                onClick={cancelEditRound}
                className="flex-1 text-sm border border-stone-300 px-3 py-3 rounded hover:bg-stone-50 min-h-11"
              >
                Отмена
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-start gap-2">
            <div className="min-w-0 flex-1">
              <span className="text-gray-400 text-xs mr-2">Раунд #{round.order}</span>
              <span className="font-semibold text-base sm:text-lg break-words">{round.title}</span>
              <span className="text-gray-400 text-xs ml-2">({round.questions.length} вопр.)</span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {sessionStatus === 'ACTIVE' && !currentRound && round.questions.length > 0 && (
                <button
                  onClick={() => handleStartRound(round.id)}
                  className="text-sm bg-green-600 text-white px-3 py-1.5 rounded hover:bg-green-700 font-medium whitespace-nowrap"
                >
                  Запустить
                </button>
              )}
              {sessionStatus !== 'ACTIVE' && (
                <IconActionButtons
                  editLabel="Изменить раунд"
                  deleteLabel="Удалить раунд"
                  onEdit={() => startEditRound(round)}
                  onDelete={() => handleDeleteRound(round)}
                />
              )}
            </div>
          </div>
        )}
      </div>

      <ul className="space-y-2 mb-4">
        {round.questions.map((q) => (
          <li
            key={q.id}
            className="flex flex-col gap-2 border border-stone-100 rounded-lg p-3 bg-stone-50"
          >
            <QuestionItem
              question={q}
              sessionStatus={sessionStatus}
              isActiveRound={currentRound?.id === round.id}
              hasCurrentQuestion={!!currentQuestion}
              isEditing={editor.editingQuestionId === q.id}
              editText={editor.editText}
              editDuration={editor.editDuration}
              onEditTextChange={(value) => setEditorField('editText', value)}
              onEditDurationChange={(value) => setEditorField('editDuration', value)}
              onStart={() => handleStartQuestion(q.id)}
              onEdit={() => startEditQuestion(q)}
              onDelete={() => handleDeleteQuestion(q)}
              onSave={() => saveEditQuestion(q.id, round.id)}
              onCancelEdit={cancelEditQuestion}
            />
          </li>
        ))}
      </ul>

      {sessionStatus !== 'ACTIVE' && (
        <>
          {editor.addQuestionRoundId === round.id ? (
            <form onSubmit={(e) => addQuestion(e, round.id)} className="flex flex-col gap-2">
              <input
                value={editor.questionText}
                onChange={(e) => setEditorField('questionText', e.target.value)}
                placeholder="Текст вопроса"
                className="w-full border rounded-lg px-4 py-3"
              />
              <div className="flex gap-2 items-center">
                <label className="text-xs text-stone-500 shrink-0">Длительность (сек):</label>
                <input
                  type="number"
                  min={5}
                  max={300}
                  value={editor.duration}
                  onChange={(e) => setEditorField('duration', Number(e.target.value))}
                  className="w-full sm:w-24 border rounded-lg px-4 py-3"
                  title="Секунды"
                />
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 bg-primary-500 text-white px-4 py-3 rounded-lg hover:bg-primary-600 disabled:opacity-50 font-medium min-h-11"
                >
                  Добавить
                </button>
                <button
                  type="button"
                  onClick={cancelAddQuestion}
                  className="flex-1 border border-stone-300 px-4 py-3 rounded-lg hover:bg-stone-50 min-h-11"
                >
                  Отмена
                </button>
              </div>
            </form>
          ) : (
            <button
              onClick={() => setEditorField('addQuestionRoundId', round.id)}
              className="w-full sm:w-auto text-sm text-primary-600 hover:text-primary-700 py-2 font-medium"
            >
              + Добавить вопрос
            </button>
          )}
        </>
      )}
    </div>
  );
}
