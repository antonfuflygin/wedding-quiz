import { useEffect, useRef, useState, useCallback } from 'react';
import type { Socket } from 'socket.io-client';
import {
  SocketEvents,
  QuestionType,
  type PlayerScreenState,
  type Question,
  type Round,
  type SessionStatePayload,
} from '@wedding-quiz/shared';
import { getStoredPlayer, storePlayer } from '@/shared/lib/storage';
import { createSocket } from '@/shared/lib/socket';

export function useQuizPlayer(slug: string) {
  const socketRef = useRef<Socket | null>(null);
  const joinedRef = useRef(false);
  const questionEndTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearQuestionEndTimeout = useCallback(() => {
    if (questionEndTimeoutRef.current) {
      clearTimeout(questionEndTimeoutRef.current);
      questionEndTimeoutRef.current = null;
    }
  }, []);

  const [screen, setScreen] = useState<PlayerScreenState>('username');
  const [username, setUsername] = useState('');
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [showWelcome, setShowWelcome] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(null);
  const [currentRound, setCurrentRound] = useState<Round | null>(null);
  const [sessionStatus, setSessionStatus] = useState<string>('WAITING');
  const [answerText, setAnswerText] = useState('');
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [error, setError] = useState('');

  const applySessionState = useCallback((state: SessionStatePayload) => {
    if (state.status === 'FINISHED') {
      setShowWelcome(false);
      setScreen('waiting');
      return;
    }
    if (state.status === 'ACTIVE' || state.currentRound || state.currentQuestion) {
      setShowWelcome(false);
    }
    setCurrentRound(state.currentRound);
    setSessionStatus(state.status);
    if (state.currentQuestion) {
      setCurrentQuestion(state.currentQuestion);
      if (state.playerState.hasAnswered) {
        setScreen('submitted');
        setAnswerText(state.playerState.answerText ?? '');
      } else if (state.endsAt) {
        const remaining = Math.max(
          0,
          Math.ceil((new Date(state.endsAt).getTime() - Date.now()) / 1000),
        );
        setRemainingSeconds(remaining);
        setScreen(remaining > 0 ? 'active' : 'time_up');
      } else {
        setScreen('active');
      }
    } else {
      setCurrentQuestion(null);
      setScreen('waiting');
    }
  }, []);

  const getWaitingMessage = useCallback(() => {
    if (sessionStatus !== 'ACTIVE') {
      return 'Ожидание начала квиза...';
    }
    if (currentRound) {
      return `Раунд «${currentRound.title}» — ожидание вопроса...`;
    }
    return 'Ожидание начала раунда...';
  }, [sessionStatus, currentRound]);

  const setupSocket = useCallback(
    (name: string, existingPlayerId?: string) => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }

      const s = createSocket();
      socketRef.current = s;

      s.on(SocketEvents.SESSION_STATE, (state: SessionStatePayload) => {
        applySessionState(state);
      });

      s.on(SocketEvents.ROUND_START, (data: { round: Round }) => {
        clearQuestionEndTimeout();
        setShowWelcome(false);
        setCurrentRound(data.round);
        setCurrentQuestion(null);
        setAnswerText('');
        setSelectedOptionId(null);
        setRemainingSeconds(0);
        setScreen('waiting');
      });

      s.on(SocketEvents.ROUND_END, () => {
        clearQuestionEndTimeout();
        setShowWelcome(false);
        setCurrentRound(null);
        setCurrentQuestion(null);
        setAnswerText('');
        setSelectedOptionId(null);
        setRemainingSeconds(0);
        setScreen('waiting');
      });

      s.on(SocketEvents.QUESTION_START, (data: { question: Question; durationSeconds: number }) => {
        clearQuestionEndTimeout();
        setShowWelcome(false);
        setCurrentQuestion(data.question);
        setAnswerText('');
        setSelectedOptionId(null);
        setRemainingSeconds(data.durationSeconds);
        setScreen('active');
      });

      s.on(SocketEvents.QUESTION_END, () => {
        setShowWelcome(false);
        setScreen((prev) => (prev === 'submitted' ? 'waiting' : 'time_up'));
        setRemainingSeconds(0);
        setCurrentQuestion(null);
        clearQuestionEndTimeout();
        questionEndTimeoutRef.current = setTimeout(() => {
          setScreen((prev) => (prev === 'time_up' ? 'waiting' : prev));
          questionEndTimeoutRef.current = null;
        }, 1500);
      });

      s.on(SocketEvents.TIMER_SYNC, (data: { remainingSeconds: number }) => {
        setRemainingSeconds(data.remainingSeconds);
        if (data.remainingSeconds <= 0) {
          setScreen((prev) => (prev === 'active' ? 'time_up' : prev));
        }
      });

      s.on(SocketEvents.QUIZ_STARTED, () => {
        setShowWelcome(false);
        setSessionStatus('ACTIVE');
        setCurrentRound(null);
        setScreen('waiting');
      });

      s.on(SocketEvents.QUIZ_ENDED, () => {
        clearQuestionEndTimeout();
        setSessionStatus('WAITING');
        setCurrentRound(null);
        setScreen('waiting');
        setCurrentQuestion(null);
        setRemainingSeconds(0);
      });

      s.on(SocketEvents.ERROR, (data: { message: string }) => {
        setError(data.message);
      });

      s.on('connect', () => {
        if (joinedRef.current) return;
        joinedRef.current = true;
        s.emit(
          SocketEvents.SESSION_JOIN,
          { slug, username: name, playerId: existingPlayerId },
          (response: { player: { id: string } }) => {
            if (response?.player?.id) {
              setPlayerId(response.player.id);
              setShowWelcome(!existingPlayerId);
              storePlayer(slug, response.player.id, name);
              setScreen('waiting');
            }
          },
        );
      });

      return s;
    },
    [slug, applySessionState, clearQuestionEndTimeout],
  );

  useEffect(() => {
    const stored = getStoredPlayer(slug);
    if (stored) {
      setUsername(stored.username);
      setScreen('waiting');
      setupSocket(stored.username, stored.playerId);
    }
    return () => {
      socketRef.current?.disconnect();
    };
  }, [slug, setupSocket, clearQuestionEndTimeout]);

  useEffect(() => () => clearQuestionEndTimeout(), [clearQuestionEndTimeout]);

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim()) return;
    setError('');
    setShowWelcome(false);
    joinedRef.current = false;
    setupSocket(username.trim());
  };

  const handleSelectOption = (optionId: string, text: string) => {
    setSelectedOptionId(optionId);
    setAnswerText(text);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!socketRef.current || !playerId || !currentQuestion || !answerText.trim()) return;
    if (screen !== 'active') return;
    if (currentQuestion.type === QuestionType.CHOICE && !selectedOptionId) return;

    socketRef.current.emit(SocketEvents.ANSWER_SUBMIT, {
      slug,
      playerId,
      questionId: currentQuestion.id,
      answerText: answerText.trim(),
    });

    setScreen('submitted');
  };

  return {
    screen,
    showWelcome,
    username,
    setUsername,
    currentQuestion,
    answerText,
    setAnswerText,
    selectedOptionId,
    handleSelectOption,
    remainingSeconds,
    error,
    getWaitingMessage,
    handleJoin,
    handleSubmit,
  };
}
