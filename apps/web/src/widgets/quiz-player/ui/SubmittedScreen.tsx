type SubmittedScreenProps = {
  answerText: string;
};

export function SubmittedScreen({ answerText }: SubmittedScreenProps) {
  return (
    <div className="text-center">
      <div className="text-5xl mb-4">✓</div>
      <p className="text-xl font-semibold text-green-600">Ответ отправлен!</p>
      {answerText && (
        <p className="mt-4 text-gray-600 bg-white rounded-xl p-4 shadow">{answerText}</p>
      )}
    </div>
  );
}
