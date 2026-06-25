import type { Question } from '@wedding-quiz/shared';
import type { PlayerScreenState } from '@wedding-quiz/shared';
import { resolveImageUrl } from '@/shared/lib/imageUrl';

type QuestionHeaderProps = {
  question: Question;
  screen: PlayerScreenState;
  remainingSeconds: number;
};

export function QuestionHeader({ question, screen, remainingSeconds }: QuestionHeaderProps) {
  const imageSrc = resolveImageUrl(question.imageUrl);
  const showText = question.text.trim().length > 0;

  return (
    <header className="bg-primary-600 text-white p-6 pb-8 shadow-md">
      <p className="text-primary-100 text-sm mb-2">Вопрос</p>
      {imageSrc && (
        <img
          src={imageSrc}
          alt=""
          className="w-full max-h-64 object-contain rounded-lg mb-4 bg-white/10"
        />
      )}
      {showText && (
        <h1 className="text-xl md:text-2xl font-bold leading-snug">{question.text}</h1>
      )}
      {(screen === 'active' || screen === 'submitted') && (
        <div className="mt-4 text-4xl font-mono font-bold text-center">{remainingSeconds}с</div>
      )}
    </header>
  );
}
