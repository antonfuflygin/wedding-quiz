import type { Question, Round } from '@wedding-quiz/shared';
import { QuizControls, getQuizControlHint } from './QuizControls';

interface QuizControlsPanelProps {
  sessionStatus: string;
  roundsWithQuestions: number;
  currentRound: Round | null;
  currentQuestion: Question | null;
  onStartQuiz: () => void;
  onEndQuiz: () => void;
  onStartRound: (roundId: string) => void;
  onEndRound: () => void;
  onEndQuestion: () => void;
  className?: string;
}

export function QuizControlsPanel({
  className = '',
  ...props
}: QuizControlsPanelProps) {
  return (
    <section
      className={`bg-white rounded-xl shadow border border-primary-100 p-4 md:p-6 ${className}`}
    >
      <h2 className="font-semibold text-lg mb-3">Управление квизом</h2>
      <QuizControls {...props} />
    </section>
  );
}

interface MobileQuizControlsBarProps extends QuizControlsPanelProps {}

export function MobileQuizControlsBar(props: MobileQuizControlsBarProps) {
  const { sessionStatus, roundsWithQuestions, currentRound, ...controlProps } = props;
  const hint = getQuizControlHint(sessionStatus, roundsWithQuestions, currentRound);

  return (
    <div className="fixed bottom-0 inset-x-0 z-50 md:hidden bg-white/95 backdrop-blur border-t border-primary-100 shadow-[0_-4px_20px_rgba(0,0,0,0.08)] px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <div className="flex flex-col gap-2 max-w-6xl mx-auto">
        <QuizControls
          sessionStatus={sessionStatus}
          roundsWithQuestions={roundsWithQuestions}
          currentRound={currentRound}
          hideHint
          {...controlProps}
        />
        {hint && <p className="text-xs text-stone-500 text-center">{hint}</p>}
      </div>
    </div>
  );
}
