import type { QuestionOption } from '@wedding-quiz/shared';

type ChoiceAnswerFormProps = {
  options: QuestionOption[];
  selectedOptionId: string | null;
  onSelectOption: (optionId: string, text: string) => void;
  onSubmit: (e: React.FormEvent) => void;
};

export function ChoiceAnswerForm({
  options,
  selectedOptionId,
  onSelectOption,
  onSubmit,
}: ChoiceAnswerFormProps) {
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="space-y-2">
        {options.map((option) => (
          <label
            key={option.id}
            className={`flex items-start gap-3 border-2 rounded-xl px-4 py-4 cursor-pointer transition-colors ${
              selectedOptionId === option.id
                ? 'border-primary-500 bg-primary-50'
                : 'border-primary-200 hover:border-primary-300'
            }`}
          >
            <input
              type="radio"
              name="answer-option"
              value={option.id}
              checked={selectedOptionId === option.id}
              onChange={() => onSelectOption(option.id, option.text)}
              className="mt-1 shrink-0"
            />
            <span className="text-lg break-words">{option.text}</span>
          </label>
        ))}
      </div>
      <button
        type="submit"
        disabled={!selectedOptionId}
        className="w-full bg-primary-500 text-white font-semibold py-4 rounded-xl hover:bg-primary-600 disabled:opacity-50 text-lg"
      >
        Отправить ответ
      </button>
    </form>
  );
}
