import type { Question, Round, RoundWithQuestions } from '@wedding-quiz/shared';
import { IconActionButtons } from './IconActionButtons';
import { QuestionItem } from './QuestionItem';

interface RoundCardProps {
  round: RoundWithQuestions;
  sessionStatus: string;
  currentRound: Round | null;
  currentQuestion: Question | null;
  editingRoundId: string | null;
  editingQuestionId: string | null;
  editRoundTitle: string;
  editText: string;
  editDuration: number;
  addQuestionRoundId: string | null;
  questionText: string;
  duration: number;
  loading: boolean;
  onEditRoundTitleChange: (value: string) => void;
  onEditTextChange: (value: string) => void;
  onEditDurationChange: (value: number) => void;
  onQuestionTextChange: (value: string) => void;
  onDurationChange: (value: number) => void;
  onStartRound: (roundId: string) => void;
  onStartQuestion: (questionId: string) => void;
  onEditRound: (round: Round) => void;
  onDeleteRound: (round: Round) => void;
  onSaveRound: (roundId: string) => void;
  onCancelEditRound: () => void;
  onEditQuestion: (question: Question) => void;
  onDeleteQuestion: (question: Question) => void;
  onSaveQuestion: (questionId: string, roundId: string) => void;
  onCancelEditQuestion: () => void;
  onAddQuestion: (e: React.FormEvent, roundId: string) => void;
  onShowAddQuestion: (roundId: string) => void;
  onCancelAddQuestion: () => void;
}

export function RoundCard({
  round,
  sessionStatus,
  currentRound,
  currentQuestion,
  editingRoundId,
  editingQuestionId,
  editRoundTitle,
  editText,
  editDuration,
  addQuestionRoundId,
  questionText,
  duration,
  loading,
  onEditRoundTitleChange,
  onEditTextChange,
  onEditDurationChange,
  onQuestionTextChange,
  onDurationChange,
  onStartRound,
  onStartQuestion,
  onEditRound,
  onDeleteRound,
  onSaveRound,
  onCancelEditRound,
  onEditQuestion,
  onDeleteQuestion,
  onSaveQuestion,
  onCancelEditQuestion,
  onAddQuestion,
  onShowAddQuestion,
  onCancelAddQuestion,
}: RoundCardProps) {
  const isEditingRound = editingRoundId === round.id && sessionStatus !== 'ACTIVE';

  return (
    <div className="border border-primary-100 rounded-xl p-3 sm:p-4">
      <div className="mb-4">
        {isEditingRound ? (
          <div className="flex flex-col gap-2">
            <input
              value={editRoundTitle}
              onChange={(e) => onEditRoundTitleChange(e.target.value)}
              className="w-full border rounded-lg px-3 py-3"
            />
            <div className="flex flex-col sm:flex-row gap-2">
              <button
                type="button"
                onClick={() => onSaveRound(round.id)}
                className="flex-1 text-sm bg-primary-500 text-white px-3 py-3 rounded hover:bg-primary-600 min-h-11"
              >
                Сохранить
              </button>
              <button
                type="button"
                onClick={onCancelEditRound}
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
                  onClick={() => onStartRound(round.id)}
                  className="text-sm bg-green-600 text-white px-3 py-1.5 rounded hover:bg-green-700 font-medium whitespace-nowrap"
                >
                  Запустить
                </button>
              )}
              {sessionStatus !== 'ACTIVE' && (
                <IconActionButtons
                  editLabel="Изменить раунд"
                  deleteLabel="Удалить раунд"
                  onEdit={() => onEditRound(round)}
                  onDelete={() => onDeleteRound(round)}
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
              roundId={round.id}
              sessionStatus={sessionStatus}
              isActiveRound={currentRound?.id === round.id}
              hasCurrentQuestion={!!currentQuestion}
              isEditing={editingQuestionId === q.id}
              editText={editText}
              editDuration={editDuration}
              onEditTextChange={onEditTextChange}
              onEditDurationChange={onEditDurationChange}
              onStart={() => onStartQuestion(q.id)}
              onEdit={() => onEditQuestion(q)}
              onDelete={() => onDeleteQuestion(q)}
              onSave={() => onSaveQuestion(q.id, round.id)}
              onCancelEdit={onCancelEditQuestion}
            />
          </li>
        ))}
      </ul>

      {sessionStatus !== 'ACTIVE' && (
        <>
          {addQuestionRoundId === round.id ? (
            <form onSubmit={(e) => onAddQuestion(e, round.id)} className="flex flex-col gap-2">
              <input
                value={questionText}
                onChange={(e) => onQuestionTextChange(e.target.value)}
                placeholder="Текст вопроса"
                className="w-full border rounded-lg px-4 py-3"
              />
              <div className="flex gap-2 items-center">
                <label className="text-xs text-stone-500 shrink-0">Длительность (сек):</label>
                <input
                  type="number"
                  min={5}
                  max={300}
                  value={duration}
                  onChange={(e) => onDurationChange(Number(e.target.value))}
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
                  onClick={onCancelAddQuestion}
                  className="flex-1 border border-stone-300 px-4 py-3 rounded-lg hover:bg-stone-50 min-h-11"
                >
                  Отмена
                </button>
              </div>
            </form>
          ) : (
            <button
              onClick={() => onShowAddQuestion(round.id)}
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
