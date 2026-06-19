'use client';

import { useShallow } from 'zustand/react/shallow';
import { useAdminSessionStore } from '../model/useAdminSessionStore';
import { QuizControls, getQuizControlHint } from './QuizControls';

interface QuizControlsPanelProps {
  className?: string;
}

function useQuizControlState() {
  return useAdminSessionStore(
    useShallow((s) => ({
      sessionStatus: s.sessionStatus,
      roundsWithQuestions: s.rounds.filter((round) => round.questions.length > 0).length,
      currentRound: s.currentRound,
      currentQuestion: s.currentQuestion,
      onStartQuiz: s.handleStartQuiz,
      onEndQuiz: s.handleEndQuiz,
      onStartRound: s.handleStartRound,
      onEndRound: s.handleEndRound,
      onEndQuestion: s.handleEndQuestion,
    })),
  );
}

export function QuizControlsPanel({ className = '' }: QuizControlsPanelProps) {
  const props = useQuizControlState();

  return (
    <section
      className={`bg-white rounded-xl shadow border border-primary-100 p-4 md:p-6 ${className}`}
    >
      <h2 className="font-semibold text-lg mb-3">Управление квизом</h2>
      <QuizControls {...props} />
    </section>
  );
}

export function MobileQuizControlsBar() {
  const { sessionStatus, roundsWithQuestions, currentRound, ...controlProps } =
    useQuizControlState();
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
