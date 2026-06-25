import { QuestionType } from '@wedding-quiz/shared';
import { questionTypeLabel } from '../lib/questionForm';
import { QuestionImageField } from './QuestionImageField';

type QuestionFormFieldsProps = {
  text: string;
  duration: number;
  type: QuestionType;
  options: string[];
  imageUrl: string | null;
  hideTextFromPlayers: boolean;
  onTextChange: (value: string) => void;
  onDurationChange: (value: number) => void;
  onTypeChange: (type: QuestionType) => void;
  onOptionChange: (index: number, value: string) => void;
  onAddOption: () => void;
  onRemoveOption: (index: number) => void;
  onImageChange: (url: string | null) => void;
  onHideTextChange: (value: boolean) => void;
};

export function QuestionFormFields({
  text,
  duration,
  type,
  options,
  imageUrl,
  hideTextFromPlayers,
  onTextChange,
  onDurationChange,
  onTypeChange,
  onOptionChange,
  onAddOption,
  onRemoveOption,
  onImageChange,
  onHideTextChange,
}: QuestionFormFieldsProps) {
  return (
    <div className="flex flex-col gap-2">
      <input
        value={text}
        onChange={(e) => onTextChange(e.target.value)}
        placeholder="Текст вопроса"
        className="w-full border rounded-lg px-3 py-3"
      />

      <QuestionImageField
        imageUrl={imageUrl}
        hideTextFromPlayers={hideTextFromPlayers}
        onImageChange={onImageChange}
        onHideTextChange={onHideTextChange}
      />

      <div className="flex flex-col gap-1">
        <label className="text-xs text-stone-500">Тип вопроса</label>
        <select
          value={type}
          onChange={(e) => onTypeChange(e.target.value as QuestionType)}
          className="w-full border rounded-lg px-3 py-3 bg-white"
        >
          <option value={QuestionType.TEXT}>{questionTypeLabel[QuestionType.TEXT]}</option>
          <option value={QuestionType.CHOICE}>{questionTypeLabel[QuestionType.CHOICE]}</option>
        </select>
      </div>

      {type === QuestionType.CHOICE && (
        <div className="flex flex-col gap-2">
          <span className="text-xs text-stone-500">Варианты ответа</span>
          {options.map((option, index) => (
            <div key={index} className="flex gap-2">
              <input
                value={option}
                onChange={(e) => onOptionChange(index, e.target.value)}
                placeholder={`Вариант ${index + 1}`}
                className="flex-1 border rounded-lg px-3 py-2 min-w-0"
              />
              <button
                type="button"
                onClick={() => onRemoveOption(index)}
                disabled={options.length <= 2}
                className="shrink-0 text-sm border border-stone-300 px-3 py-2 rounded hover:bg-stone-50 disabled:opacity-40 min-h-11"
              >
                −
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={onAddOption}
            className="w-full sm:w-auto text-sm text-primary-600 hover:text-primary-700 py-1 font-medium"
          >
            + Добавить вариант
          </button>
        </div>
      )}

      <div className="flex flex-col gap-2">
        <label className="text-xs text-stone-500">Длительность (сек):</label>
        <input
          type="number"
          min={5}
          max={300}
          value={duration}
          onChange={(e) => onDurationChange(Number(e.target.value))}
          className="w-full border rounded-lg px-3 py-3"
          title="Секунды"
        />
      </div>
    </div>
  );
}
