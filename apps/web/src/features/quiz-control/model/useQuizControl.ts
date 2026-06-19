'use client';

import { useCallback, useEffect, useState, type Dispatch, type MutableRefObject, type SetStateAction } from 'react';
import {
  SocketEvents,
  type Question,
  type QuizEndedPayload,
  type Player,
  type Round,
  type RoundWithQuestions,
} from '@wedding-quiz/shared';
import type { Socket } from 'socket.io-client';
import { normalizeSessionStatus } from '@/entities/session';
import { api } from '@/shared/api';
import { getAdminToken } from '@/shared/lib/auth';
import { getErrorMessage } from '@/shared/lib/error';
import { createSocket } from '@/shared/lib/socket';

interface UseQuizControlOptions {
  setRounds: Dispatch<SetStateAction<RoundWithQuestions[]>>;
  clearAnswersRef: MutableRefObject<() => void>;
}

export function useQuizControl(
  slug: string,
  { setRounds, clearAnswersRef }: UseQuizControlOptions,
) {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [players, setPlayers] = useState<Player[]>([]);
  const [currentRound, setCurrentRound] = useState<Round | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(null);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [sessionStatus, setSessionStatus] = useState<string>('WAITING');
  const [summary, setSummary] = useState<QuizEndedPayload['summary'] | null>(null);

  const loadData = useCallback(async () => {
    const [session, rs, pls] = await Promise.all([
      api.getSession(slug),
      api.getRounds(),
      api.getPlayers(slug),
    ]);
    const status = normalizeSessionStatus(session.status);
    setSessionStatus(status);
    setRounds(rs);
    setPlayers(pls);
    setCurrentRound(status === 'ACTIVE' ? session.currentRound : null);
    setCurrentQuestion(status === 'ACTIVE' ? session.currentQuestion : null);
    if (session.questionEndsAt && status === 'ACTIVE') {
      const remaining = Math.max(
        0,
        Math.ceil((new Date(session.questionEndsAt).getTime() - Date.now()) / 1000),
      );
      setRemainingSeconds(remaining);
    } else {
      setRemainingSeconds(0);
    }

    if (status === 'WAITING') {
      try {
        const summaryData = await api.getQuizSummary(slug);
        setSummary(summaryData.answers.length > 0 ? summaryData : null);
      } catch {
        setSummary(null);
      }
    }
  }, [slug, setRounds]);

  useEffect(() => {
    loadData().catch(console.error);
  }, [loadData]);

  useEffect(() => {
    const s = createSocket();
    setSocket(s);

    s.on('connect', () => {
      const token = getAdminToken();
      if (!token) return;
      s.emit(SocketEvents.SESSION_ADMIN_JOIN, { slug, token });
    });

    s.on(SocketEvents.PLAYER_LIST, (data: { players: Player[] }) => {
      setPlayers(data.players);
    });

    s.on(SocketEvents.PLAYER_JOINED, (data: { player: Player }) => {
      setPlayers((prev) => {
        if (prev.find((p) => p.id === data.player.id)) return prev;
        return [...prev, data.player];
      });
    });

    s.on(SocketEvents.PLAYER_LEFT, (data: { playerId: string }) => {
      setPlayers((prev) => prev.filter((p) => p.id !== data.playerId));
    });

    s.on(SocketEvents.ROUND_START, (data: { round: Round }) => {
      setCurrentRound(data.round);
      setCurrentQuestion(null);
      clearAnswersRef.current();
    });

    s.on(SocketEvents.ROUND_END, () => {
      setCurrentRound(null);
      setCurrentQuestion(null);
      setRemainingSeconds(0);
      clearAnswersRef.current();
    });

    s.on(SocketEvents.QUESTION_START, (data: { question: Question }) => {
      setCurrentQuestion(data.question);
      clearAnswersRef.current();
    });

    s.on(SocketEvents.QUESTION_END, () => {
      setCurrentQuestion(null);
      setRemainingSeconds(0);
    });

    s.on(SocketEvents.TIMER_SYNC, (data: { remainingSeconds: number }) => {
      setRemainingSeconds(data.remainingSeconds);
    });

    s.on(SocketEvents.QUIZ_STARTED, () => {
      setSessionStatus('ACTIVE');
      setCurrentRound(null);
      setCurrentQuestion(null);
    });

    s.on(SocketEvents.QUIZ_ENDED, (data: QuizEndedPayload) => {
      setSessionStatus('WAITING');
      setSummary(data.summary);
      setCurrentRound(null);
      setCurrentQuestion(null);
      clearAnswersRef.current();
      setRemainingSeconds(0);
    });

    return () => {
      s.disconnect();
      setSocket(null);
    };
  }, [slug, clearAnswersRef]);

  const handleStartQuiz = async () => {
    try {
      await api.startQuiz(slug);
      setSessionStatus('ACTIVE');
      setSummary(null);
      clearAnswersRef.current();
      setCurrentRound(null);
      setCurrentQuestion(null);
      setRemainingSeconds(0);
    } catch (err) {
      alert(getErrorMessage(err));
    }
  };

  const handleEndQuiz = async () => {
    try {
      await api.endQuiz(slug);
      setSessionStatus('WAITING');
      setCurrentRound(null);
      setCurrentQuestion(null);
      setRemainingSeconds(0);
      clearAnswersRef.current();
      const summaryData = await api.getQuizSummary(slug);
      setSummary(summaryData.answers.length > 0 ? summaryData : null);
    } catch (err) {
      alert(getErrorMessage(err));
    }
  };

  const handleStartRound = async (roundId: string) => {
    try {
      const result = await api.startRound(slug, roundId);
      setCurrentRound(result.round);
      setCurrentQuestion(null);
      clearAnswersRef.current();
    } catch (err) {
      alert(getErrorMessage(err));
    }
  };

  const handleEndRound = async () => {
    try {
      await api.endRound(slug);
      setCurrentRound(null);
      setCurrentQuestion(null);
      setRemainingSeconds(0);
      clearAnswersRef.current();
    } catch (err) {
      alert(getErrorMessage(err));
    }
  };

  const handleStartQuestion = async (questionId: string) => {
    try {
      const result = await api.startQuestion(slug, questionId);
      setCurrentQuestion(result.question);
      clearAnswersRef.current();
    } catch (err) {
      alert(getErrorMessage(err));
    }
  };

  const handleEndQuestion = async () => {
    try {
      await api.endQuestion(slug);
      setCurrentQuestion(null);
      setRemainingSeconds(0);
    } catch (err) {
      alert(getErrorMessage(err));
    }
  };

  return {
    socket,
    players,
    currentRound,
    setCurrentRound,
    currentQuestion,
    setCurrentQuestion,
    remainingSeconds,
    sessionStatus,
    summary,
    handleStartQuiz,
    handleEndQuiz,
    handleStartRound,
    handleEndRound,
    handleStartQuestion,
    handleEndQuestion,
  };
}
