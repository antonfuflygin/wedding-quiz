'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { useParams } from 'next/navigation';
import { io, Socket } from 'socket.io-client';
import {
  SocketEvents,
  type PlayerScreenState,
  type Question,
  type Round,
  type SessionStatePayload,
} from '@wedding-quiz/shared';
import { getSocketUrl } from '@/lib/api';

const STORAGE_KEY = 'wedding-quiz-player';

function getStoredPlayer(slug: string): { playerId: string; username: string } | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(`${STORAGE_KEY}:${slug}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function storePlayer(slug: string, playerId: string, username: string) {
  localStorage.setItem(`${STORAGE_KEY}:${slug}`, JSON.stringify({ playerId, username }));
}

export default function QuizPlayerPage() {
  const params = useParams();
  const slug = params.slug as string;
  const socketRef = useRef<Socket | null>(null);
  const joinedRef = useRef(false);

  const [screen, setScreen] = useState<PlayerScreenState>('username');
  const [username, setUsername] = useState('');
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(null);
  const [currentRound, setCurrentRound] = useState<Round | null>(null);
  const [sessionStatus, setSessionStatus] = useState<string>('WAITING');
  const [answerText, setAnswerText] = useState('');
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [error, setError] = useState('');

  const applySessionState = useCallback((state: SessionStatePayload) => {
    if (state.status === 'FINISHED') {
      setScreen('waiting');
      return;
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

  const getWaitingMessage = () => {
    if (sessionStatus !== 'ACTIVE') {
      return 'Ожидание начала квиза...';
    }
    if (currentRound) {
      return `Раунд «${currentRound.title}» — ожидание вопроса...`;
    }
    return 'Ожидание начала раунда...';
  };

  const setupSocket = useCallback(
    (name: string, existingPlayerId?: string) => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }

      const s = io(getSocketUrl(), { transports: ['websocket', 'polling'] });
      socketRef.current = s;

      s.on(SocketEvents.SESSION_STATE, (state: SessionStatePayload) => {
        applySessionState(state);
      });

      s.on(SocketEvents.ROUND_START, (data: { round: Round }) => {
        setCurrentRound(data.round);
        setCurrentQuestion(null);
        setAnswerText('');
        setRemainingSeconds(0);
        setScreen('waiting');
      });

      s.on(SocketEvents.ROUND_END, () => {
        setCurrentRound(null);
        setCurrentQuestion(null);
        setRemainingSeconds(0);
        setScreen('waiting');
      });

      s.on(SocketEvents.QUESTION_START, (data: { question: Question; durationSeconds: number }) => {
        setCurrentQuestion(data.question);
        setAnswerText('');
        setRemainingSeconds(data.durationSeconds);
        setScreen('active');
      });

      s.on(SocketEvents.QUESTION_END, () => {
        setScreen((prev) => (prev === 'submitted' ? 'waiting' : 'time_up'));
        setRemainingSeconds(0);
        setCurrentQuestion(null);
        setTimeout(() => setScreen('waiting'), 1500);
      });

      s.on(SocketEvents.TIMER_SYNC, (data: { remainingSeconds: number }) => {
        setRemainingSeconds(data.remainingSeconds);
        if (data.remainingSeconds <= 0) {
          setScreen((prev) => (prev === 'active' ? 'time_up' : prev));
        }
      });

      s.on(SocketEvents.QUIZ_STARTED, () => {
        setSessionStatus('ACTIVE');
        setCurrentRound(null);
        setScreen('waiting');
      });

      s.on(SocketEvents.QUIZ_ENDED, () => {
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
              storePlayer(slug, response.player.id, name);
              setScreen('waiting');
            }
          },
        );
      });

      return s;
    },
    [slug, applySessionState],
  );

  useEffect(() => {
    const stored = getStoredPlayer(slug);
    if (stored) {
      setUsername(stored.username);
      setPlayerId(stored.playerId);
      setScreen('waiting');
      setupSocket(stored.username, stored.playerId);
    }
    return () => {
      socketRef.current?.disconnect();
    };
  }, [slug, setupSocket]);

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim()) return;
    setError('');
    joinedRef.current = false;
    setupSocket(username.trim());
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!socketRef.current || !playerId || !currentQuestion || !answerText.trim()) return;
    if (screen !== 'active') return;

    socketRef.current.emit(SocketEvents.ANSWER_SUBMIT, {
      slug,
      playerId,
      questionId: currentQuestion.id,
      answerText: answerText.trim(),
    });

    setScreen('submitted');
  };

  const statusMessage: Record<PlayerScreenState, string> = {
    username: '',
    waiting: getWaitingMessage(),
    active: '',
    submitted: 'Ответ отправлен!',
    time_up: 'Время вышло',
    finished: 'Квиз завершён. Спасибо за участие!',
  };

  if (screen === 'username') {
    return (
      <main className="min-h-screen flex flex-col justify-center p-6 max-w-md mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-primary-700">Свадебный квиз</h1>
          <p className="text-stone-500 mt-2">Введите ваше имя</p>
        </div>
        <form onSubmit={handleJoin} className="space-y-4">
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Ваше имя"
            className="w-full border-2 border-primary-200 rounded-xl px-4 py-4 text-lg focus:outline-none focus:border-primary-500"
            autoFocus
            maxLength={50}
          />
          <button
            type="submit"
            className="w-full bg-primary-500 text-white font-semibold py-4 rounded-xl hover:bg-primary-600 text-lg"
          >
            Войти в квиз
          </button>
          {error && <p className="text-red-500 text-sm text-center">{error}</p>}
        </form>
      </main>
    );
  }

  return (
    <main className="min-h-screen flex flex-col">
      {currentQuestion && screen !== 'waiting' && screen !== 'finished' && (
        <header className="bg-primary-600 text-white p-6 pb-8 shadow-md">
          <p className="text-primary-100 text-sm mb-2">Вопрос</p>
          <h1 className="text-xl md:text-2xl font-bold leading-snug">{currentQuestion.text}</h1>
          {(screen === 'active' || screen === 'submitted') && (
            <div className="mt-4 text-4xl font-mono font-bold text-center">
              {remainingSeconds}с
            </div>
          )}
        </header>
      )}

      <div className="flex-1 flex flex-col justify-center p-6 max-w-md mx-auto w-full">
        {screen === 'waiting' && (
          <div className="text-center">
            <div className="animate-pulse text-6xl mb-4">💍</div>
            <p className="text-xl text-gray-600">{getWaitingMessage()}</p>
            <p className="text-sm text-gray-400 mt-2">Привет, {username}!</p>
          </div>
        )}

        {screen === 'active' && currentQuestion && (
          <form onSubmit={handleSubmit} className="space-y-4">
            <textarea
              value={answerText}
              onChange={(e) => setAnswerText(e.target.value)}
              placeholder="Ваш ответ..."
              rows={4}
              className="w-full border-2 border-primary-200 rounded-xl px-4 py-4 text-lg focus:outline-none focus:border-primary-500 resize-none"
              autoFocus
            />
            <button
              type="submit"
              disabled={!answerText.trim()}
              className="w-full bg-primary-500 text-white font-semibold py-4 rounded-xl hover:bg-primary-600 disabled:opacity-50 text-lg"
            >
              Отправить ответ
            </button>
          </form>
        )}

        {screen === 'submitted' && (
          <div className="text-center">
            <div className="text-5xl mb-4">✓</div>
            <p className="text-xl font-semibold text-green-600">{statusMessage.submitted}</p>
            {answerText && (
              <p className="mt-4 text-gray-600 bg-white rounded-xl p-4 shadow">{answerText}</p>
            )}
          </div>
        )}

        {screen === 'time_up' && (
          <div className="text-center">
            <div className="text-5xl mb-4">⏱</div>
            <p className="text-xl font-semibold text-orange-600">{statusMessage.time_up}</p>
          </div>
        )}

        {screen === 'finished' && (
          <div className="text-center">
            <div className="text-6xl mb-4">🎉</div>
            <p className="text-xl font-semibold text-primary-700">{statusMessage.finished}</p>
          </div>
        )}

        {error && <p className="text-red-500 text-sm text-center mt-4">{error}</p>}
      </div>
    </main>
  );
}
