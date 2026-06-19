import type { Question } from '@wedding-quiz/shared';
import { IconActionButtons } from './IconActionButtons';

interface QuestionItemProps {
  question: Question;
  roundId: string;
  sessionStatus: string;
  isActiveRound: boolean;
  hasCurrentQuestion: boolean;
  isEditing: boolean;
  editText: string;
  editDuration: number;
  onEditTextChange: (value: string) => void;
  onEditDurationChange: (value: number) => void;
  onStart: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onSave: () => void;
  onCancelEdit: () => void;
}

export function QuestionItem({
  question,
  sessionStatus,
  isActiveRound,
  hasCurrentQuestion,
  isEditing,
  editText,
  editDuration,
  onEditTextChange,
  onEditDurationChange,
  onStart,
  onEdit,
  onDelete,
  onSave,
  onCancelEdit,
}: QuestionItemProps) {
  if (isEditing && sessionStatus !== 'ACTIVE') {
    return (
      <div className="flex flex-col gap-2">
        <input
          value={editText}
          onChange={(e) => onEditTextChange(e.target.value)}
          className="w-full border rounded-lg px-3 py-3"
        />
        <div className="flex gap-2 items-center">
          <label className="text-xs text-stone-500 shrink-0 sm:hidden">Сек:</label>
          <input
            type="number"
            min={5}
            max={300}
            value={editDuration}
            onChange={(e) => onEditDurationChange(Number(e.target.value))}
            className="w-full sm:w-24 border rounded-lg px-3 py-3"
            title="Секунды"
          />
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <button
            type="button"
            onClick={onSave}
            className="flex-1 text-sm bg-primary-500 text-white px-3 py-3 rounded hover:bg-primary-600 min-h-11"
          >
            Сохранить
          </button>
          <button
            type="button"
            onClick={onCancelEdit}
            className="flex-1 text-sm border border-stone-300 px-3 py-3 rounded hover:bg-stone-50 min-h-11"
          >
            Отмена
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-2">
      <div className="min-w-0 flex-1">
        <span className="text-gray-400 text-xs mr-2">#{question.order}</span>
        <span className="break-words">{question.text}</span>
        <span className="text-gray-400 text-xs ml-2">({question.durationSeconds}с)</span>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        {sessionStatus === 'ACTIVE' && isActiveRound && !hasCurrentQuestion && (
          <button
            onClick={onStart}
            className="text-sm bg-primary-500 text-white px-3 py-1.5 rounded hover:bg-primary-600 font-medium whitespace-nowrap"
          >
            Запустить
          </button>
        )}
        {sessionStatus !== 'ACTIVE' && (
          <IconActionButtons
            editLabel="Изменить вопрос"
            deleteLabel="Удалить вопрос"
            onEdit={onEdit}
            onDelete={onDelete}
          />
        )}
      </div>
    </div>
  );
}
