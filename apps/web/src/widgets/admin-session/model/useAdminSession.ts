'use client';

import { useRef } from 'react';
import { useCopyPlayerLink } from '@/features/copy-player-link';
import { useLiveAnswers } from '@/features/live-answers';
import { useManageRounds, type ManageRoundsSync } from '@/features/manage-rounds';
import { useQuizControl } from '@/features/quiz-control';
import { useSessionCleanup } from '@/features/session-cleanup';

export function useAdminSession(slug: string) {
  const clearAnswersRef = useRef<() => void>(() => {});
  const syncRef = useRef<ManageRoundsSync>({
    currentRound: null,
    currentQuestion: null,
    setCurrentRound: () => {},
    setCurrentQuestion: () => {},
  });

  const copyLink = useCopyPlayerLink(slug);
  const cleanup = useSessionCleanup(slug);
  const manageRounds = useManageRounds(syncRef);
  const { socket, ...quizControl } = useQuizControl(slug, {
    setRounds: manageRounds.setRounds,
    clearAnswersRef,
  });
  const liveAnswers = useLiveAnswers(socket);

  clearAnswersRef.current = liveAnswers.clearAnswers;
  syncRef.current = {
    currentRound: quizControl.currentRound,
    currentQuestion: quizControl.currentQuestion,
    setCurrentRound: quizControl.setCurrentRound,
    setCurrentQuestion: quizControl.setCurrentQuestion,
  };

  const roundsWithQuestions = manageRounds.rounds.filter((round) => round.questions.length > 0).length;

  return {
    slug,
    ...copyLink,
    ...cleanup,
    ...liveAnswers,
    ...manageRounds,
    ...quizControl,
    roundsWithQuestions,
  };
}

export type AdminSessionState = ReturnType<typeof useAdminSession>;
