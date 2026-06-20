import type { Question } from '@wedding-quiz/shared';
import { IconActionButtons } from './IconActionButtons';
import { PlaybackButton } from './PlaybackButton';

interface QuestionItemProps {
  question: Question;
  sessionStatus: string;
  isRunning: boolean;
  isActive: boolean;
  hasCurrentQuestion: boolean;
  roundAutoPlay: boolean;
  canSelectActive: boolean;
  isEditing: boolean;
  editText: string;
  editDuration: number;
  onEditTextChange: (value: string) => void;
  onEditDurationChange: (value: number) => void;
  onSelectActive: () => void;
  onStart: () => void;
  onPause: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onSave: () => void;
  onCancelEdit: () => void;
}

export function QuestionItem({
  question,
  sessionStatus,
  isRunning,
  isActive,
  hasCurrentQuestion,
  roundAutoPlay,
  canSelectActive,
  isEditing,
  editText,
  editDuration,
  onEditTextChange,
  onEditDurationChange,
  onSelectActive,
  onStart,
  onPause,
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
        <div className="flex flex-col gap-2">
          <label className="text-xs text-stone-500">Сек:</label>
          <input
            type="number"
            min={5}
            max={300}
            value={editDuration}
            onChange={(e) => onEditDurationChange(Number(e.target.value))}
            className="w-full border rounded-lg px-3 py-3"
            title="Секунды"
          />
        </div>
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={onSave}
            className="w-full text-sm bg-primary-500 text-white px-3 py-3 rounded hover:bg-primary-600 min-h-11"
          >
            Сохранить
          </button>
          <button
            type="button"
            onClick={onCancelEdit}
            className="w-full text-sm border border-stone-300 px-3 py-3 rounded hover:bg-stone-50 min-h-11"
          >
            Отмена
          </button>
        </div>
      </div>
    );
  }

  const showPlayback =
    sessionStatus === 'ACTIVE' &&
    (isRunning || (!hasCurrentQuestion && !roundAutoPlay));

  return (
    <div
      className={`flex items-start gap-2 rounded-lg -mx-1 px-1 ${
        isRunning ? 'bg-green-50 ring-1 ring-green-200' : isActive ? 'bg-primary-50/80' : ''
      }`}
    >
      <button
        type="button"
        disabled={!canSelectActive}
        onClick={onSelectActive}
        className={`flex flex-col gap-0.5 min-w-0 flex-1 text-left py-0.5 ${
          canSelectActive ? 'cursor-pointer' : 'cursor-default'
        }`}
      >
        <span className="text-gray-400 text-xs flex items-center gap-2">
          #{question.order}
          {isRunning && <span className="text-green-700 font-medium">Идёт сейчас</span>}
          {!isRunning && isActive && <span className="text-primary-600 font-medium">Активный</span>}
        </span>
        <span className="break-words">{question.text}</span>
        <span className="text-gray-400 text-xs">({question.durationSeconds}с)</span>
      </button>
      {showPlayback && (
        <PlaybackButton
          isRunning={isRunning}
          onPlay={onStart}
          onPause={onPause}
          playLabel="Запустить вопрос"
          pauseLabel="Завершить вопрос"
          variant="question"
        />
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
  );
}
