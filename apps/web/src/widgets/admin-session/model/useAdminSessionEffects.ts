'use client';

import { useEffect } from 'react';
import {
  SocketEvents,
  type AnswerReceivedPayload,
  type Player,
  type Question,
  type QuestionEndPayload,
  type QuizEndedPayload,
  type Round,
  type RoundEndPayload,
} from '@wedding-quiz/shared';
import { getAdminToken } from '@/shared/lib/auth';
import { createSocket } from '@/shared/lib/socket';
import { useAdminSessionStoreApi } from './useAdminSessionStore';

export function useAdminSessionEffects() {
  const store = useAdminSessionStoreApi();

  useEffect(() => {
    void store.getState().loadData().catch(console.error);
  }, [store]);

  useEffect(() => {
    const { slug, setPlayerUrl } = store.getState();
    setPlayerUrl(`${window.location.origin}/quiz/${slug}`);
  }, [store]);

  useEffect(() => {
    const socket = createSocket();
    store.getState().setSocket(socket);

    socket.on('connect', () => {
      const token = getAdminToken();
      if (!token) return;
      const { slug } = store.getState();
      socket.emit(SocketEvents.SESSION_ADMIN_JOIN, { slug, token });
    });

    socket.on(SocketEvents.PLAYER_LIST, (data: { players: Player[] }) => {
      store.getState().setPlayerList(data.players);
    });

    socket.on(SocketEvents.PLAYER_JOINED, (data: { player: Player }) => {
      store.getState().playerJoined(data.player);
    });

    socket.on(SocketEvents.PLAYER_LEFT, (data: { playerId: string }) => {
      store.getState().playerLeft(data.playerId);
    });

    socket.on(SocketEvents.ROUND_START, (data: { round: Round }) => {
      store.getState().roundStarted(data.round);
    });

    socket.on(SocketEvents.ROUND_END, (data: RoundEndPayload) => {
      store.getState().roundEnded({
        roundId: data.roundId,
        activeRound: data.activeRound,
        activeQuestion: data.activeQuestion,
      });
    });

    socket.on(SocketEvents.QUESTION_START, (data: { question: Question }) => {
      store.getState().questionStarted(data.question);
    });

    socket.on(SocketEvents.QUESTION_END, (data: QuestionEndPayload) => {
      store.getState().questionEnded({ activeQuestion: data.activeQuestion });
    });

    socket.on(SocketEvents.TIMER_SYNC, (data: { remainingSeconds: number }) => {
      store.getState().timerSync(data.remainingSeconds);
    });

    socket.on(SocketEvents.QUIZ_STARTED, () => {
      store.getState().quizStarted();
    });

    socket.on(SocketEvents.QUIZ_ENDED, (data: QuizEndedPayload) => {
      store.getState().quizEnded(data.summary);
    });

    socket.on(SocketEvents.ANSWER_RECEIVED, (data: AnswerReceivedPayload) => {
      store.getState().addAnswer(data);
      const { rounds, loadRoundSummary } = store.getState();
      const round = rounds.find((r) =>
        r.questions.some((q) => q.id === data.answer.questionId),
      );
      if (round) void loadRoundSummary(round.id);
    });

    return () => {
      socket.disconnect();
      store.getState().setSocket(null);
    };
  }, [store]);
}

export function AdminSessionEffects() {
  useAdminSessionEffects();
  return null;
}
