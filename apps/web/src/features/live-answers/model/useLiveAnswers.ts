'use client';

import { useCallback, useEffect, useState } from 'react';
import { SocketEvents, type AnswerReceivedPayload } from '@wedding-quiz/shared';
import type { Socket } from 'socket.io-client';
import type { AnswerRow } from '@/entities/answer';

export function useLiveAnswers(socket: Socket | null) {
  const [answers, setAnswers] = useState<AnswerRow[]>([]);

  const clearAnswers = useCallback(() => setAnswers([]), []);

  useEffect(() => {
    if (!socket) return;

    const handler = (data: AnswerReceivedPayload) => {
      setAnswers((prev) => [...prev, data]);
    };

    socket.on(SocketEvents.ANSWER_RECEIVED, handler);
    return () => {
      socket.off(SocketEvents.ANSWER_RECEIVED, handler);
    };
  }, [socket]);

  return { answers, clearAnswers };
}
