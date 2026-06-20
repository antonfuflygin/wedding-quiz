import type { Question, Round } from '@wedding-quiz/shared';

interface QuizControlsProps {
  sessionStatus: string;
  roundsWithQuestions: number;
  currentRound: Round | null;
  currentQuestion: Question | null;
  onStartQuiz: () => void;
  onEndQuiz: () => void;
  onStartRound: (roundId: string) => void;
  onEndRound: () => void;
  onEndQuestion: () => void;
  hideHint?: boolean;
}

export function getQuizControlHint(
  sessionStatus: string,
  roundsWithQuestions: number,
  currentRound: Round | null,
): string | null {
  if (sessionStatus === 'WAITING' && roundsWithQuestions === 0) {
    return 'Добавьте хотя бы один раунд с вопросами';
  }
  if (sessionStatus === 'ACTIVE' && !currentRound) {
    return 'Квиз запущен. Нажмите «Запустить раунд» — вопросы пойдут автоматически.';
  }
  return null;
}

export function QuizControls({
  sessionStatus,
  roundsWithQuestions,
  currentRound,
  currentQuestion,
  onStartQuiz,
  onEndQuiz,
  onEndRound,
  onEndQuestion,
  hideHint = false,
}: QuizControlsProps) {
  const hint = getQuizControlHint(sessionStatus, roundsWithQuestions, currentRound);

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {sessionStatus === 'WAITING' && (
          <button
            onClick={onStartQuiz}
            disabled={roundsWithQuestions === 0}
            className="w-full sm:w-auto bg-green-500 text-white px-4 py-3 rounded-lg hover:bg-green-600 disabled:opacity-50 text-sm font-medium min-h-11"
          >
            Запустить квиз
          </button>
        )}
        {sessionStatus === 'ACTIVE' && (
          <>
            {currentQuestion && (
              <button
                onClick={onEndQuestion}
                className="w-full sm:w-auto bg-orange-500 text-white px-4 py-3 rounded-lg hover:bg-orange-600 text-sm font-medium min-h-11"
              >
                Завершить вопрос
              </button>
            )}
            {currentRound && !currentQuestion && (
              <button
                onClick={onEndRound}
                className="w-full sm:w-auto bg-amber-500 text-white px-4 py-3 rounded-lg hover:bg-amber-600 text-sm font-medium min-h-11"
              >
                Завершить раунд
              </button>
            )}
            <button
              onClick={onEndQuiz}
              className="w-full sm:w-auto bg-red-500 text-white px-4 py-3 rounded-lg hover:bg-red-600 text-sm font-medium min-h-11"
            >
              Завершить квиз
            </button>
          </>
        )}
      </div>
      {!hideHint && hint && <p className="text-sm text-stone-500 mt-2">{hint}</p>}
    </>
  );
}
