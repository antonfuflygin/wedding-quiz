import type { Question } from '@wedding-quiz/shared';
import { QuestionType } from '@wedding-quiz/shared';
import { QuestionFormFields } from '@/features/manage-rounds/ui/QuestionFormFields';
import { questionTypeLabel } from '@/features/manage-rounds/lib/questionForm';
import { ImageIcon } from 'lucide-react';
import { resolveImageUrl } from '@/shared/lib/imageUrl';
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
  editQuestionType: QuestionType;
  editQuestionOptions: string[];
  editImageUrl: string | null;
  editHideTextFromPlayers: boolean;
  onEditTextChange: (value: string) => void;
  onEditDurationChange: (value: number) => void;
  onEditQuestionTypeChange: (type: QuestionType) => void;
  onEditOptionChange: (index: number, value: string) => void;
  onEditImageChange: (url: string | null) => void;
  onEditHideTextChange: (value: boolean) => void;
  onAddEditOption: () => void;
  onRemoveEditOption: (index: number) => void;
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
  editQuestionType,
  editQuestionOptions,
  editImageUrl,
  editHideTextFromPlayers,
  onEditTextChange,
  onEditDurationChange,
  onEditQuestionTypeChange,
  onEditOptionChange,
  onEditImageChange,
  onEditHideTextChange,
  onAddEditOption,
  onRemoveEditOption,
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
        <QuestionFormFields
          text={editText}
          duration={editDuration}
          type={editQuestionType}
          options={editQuestionOptions}
          imageUrl={editImageUrl}
          hideTextFromPlayers={editHideTextFromPlayers}
          onTextChange={onEditTextChange}
          onDurationChange={onEditDurationChange}
          onTypeChange={onEditQuestionTypeChange}
          onOptionChange={onEditOptionChange}
          onImageChange={onEditImageChange}
          onHideTextChange={onEditHideTextChange}
          onAddOption={onAddEditOption}
          onRemoveOption={onRemoveEditOption}
        />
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

  const previewUrl = resolveImageUrl(question.imageUrl);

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
        <span className="text-gray-400 text-xs flex items-center gap-2 flex-wrap">
          #{question.order}
          <span className="text-stone-500">{questionTypeLabel[question.type]}</span>
          {question.imageUrl && (
            <ImageIcon className="w-3.5 h-3.5 text-stone-500" aria-label="С изображением" />
          )}
          {question.hideTextFromPlayers && (
            <span className="text-amber-700">текст скрыт</span>
          )}
          {isRunning && <span className="text-green-700 font-medium">Идёт сейчас</span>}
          {!isRunning && isActive && <span className="text-primary-600 font-medium">Активный</span>}
        </span>
        <span className="break-words">{question.text}</span>
        {previewUrl && (
          <img
            src={previewUrl}
            alt=""
            className="mt-1 max-h-20 w-auto rounded border border-stone-200 object-contain"
          />
        )}
        {question.type === QuestionType.CHOICE && question.options.length > 0 && (
          <span className="text-gray-400 text-xs break-words">
            {question.options.map((option) => option.text).join(' · ')}
          </span>
        )}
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
