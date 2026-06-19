type AnswerFormProps = {
  answerText: string;
  onAnswerTextChange: (text: string) => void;
  onSubmit: (e: React.FormEvent) => void;
};

export function AnswerForm({ answerText, onAnswerTextChange, onSubmit }: AnswerFormProps) {
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <textarea
        value={answerText}
        onChange={(e) => onAnswerTextChange(e.target.value)}
        placeholder="Ваш ответ..."
        rows={4}
        className="w-full border-2 border-primary-200 rounded-xl px-4 py-4 text-lg focus:outline-none focus:border-primary-500 resize-none"
        autoFocus
      />
      <button
        type="submit"
        disabled={!answerText.trim()}
        className="w-full bg-primary-500 text-white font-semibold py-4 rounded-xl hover:bg-primary-600 disabled:opacity-50 text-lg"
      >
        Отправить ответ
      </button>
    </form>
  );
}
