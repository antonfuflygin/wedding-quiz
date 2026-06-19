import type { Question } from '@wedding-quiz/shared';
import type { PlayerScreenState } from '@wedding-quiz/shared';

type QuestionHeaderProps = {
  question: Question;
  screen: PlayerScreenState;
  remainingSeconds: number;
};

export function QuestionHeader({ question, screen, remainingSeconds }: QuestionHeaderProps) {
  return (
    <header className="bg-primary-600 text-white p-6 pb-8 shadow-md">
      <p className="text-primary-100 text-sm mb-2">Вопрос</p>
      <h1 className="text-xl md:text-2xl font-bold leading-snug">{question.text}</h1>
      {(screen === 'active' || screen === 'submitted') && (
        <div className="mt-4 text-4xl font-mono font-bold text-center">{remainingSeconds}с</div>
      )}
    </header>
  );
}
