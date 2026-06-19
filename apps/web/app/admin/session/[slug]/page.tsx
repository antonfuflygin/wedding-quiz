'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { io, Socket } from 'socket.io-client';
import {
  SocketEvents,
  type Answer,
  type Player,
  type Question,
  type QuizEndedPayload,
  type AnswerReceivedPayload,
  type Round,
  type RoundWithQuestions,
} from '@wedding-quiz/shared';
import { api, getSocketUrl } from '@/lib/api';
import { getAdminToken } from '@/lib/auth';
import { Pencil, Trash2 } from 'lucide-react';

function normalizeSessionStatus(status: string): string {
  return status === 'FINISHED' ? 'WAITING' : status;
}

interface AnswerRow {
  answer: Answer;
  player: Player;
}

export default function AdminSessionPage() {
  const params = useParams();
  const slug = params.slug as string;

  const [playerUrl, setPlayerUrl] = useState('');
  const [players, setPlayers] = useState<Player[]>([]);
  const [rounds, setRounds] = useState<RoundWithQuestions[]>([]);
  const [answers, setAnswers] = useState<AnswerRow[]>([]);
  const [currentRound, setCurrentRound] = useState<Round | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(null);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [sessionStatus, setSessionStatus] = useState<string>('WAITING');
  const [summary, setSummary] = useState<QuizEndedPayload['summary'] | null>(null);

  const [roundTitle, setRoundTitle] = useState('');
  const [questionText, setQuestionText] = useState('');
  const [duration, setDuration] = useState(30);
  const [addQuestionRoundId, setAddQuestionRoundId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [cleanupLoading, setCleanupLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(null);
  const [editingRoundId, setEditingRoundId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [editDuration, setEditDuration] = useState(30);
  const [editRoundTitle, setEditRoundTitle] = useState('');

  const roundsWithQuestions = rounds.filter((round) => round.questions.length > 0).length;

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
  }, [slug]);

  useEffect(() => {
    setPlayerUrl(`${window.location.origin}/quiz/${slug}`);
    loadData().catch(console.error);
  }, [slug, loadData]);

  useEffect(() => {
    const socket: Socket = io(getSocketUrl(), { transports: ['websocket', 'polling'] });

    socket.on('connect', () => {
      const token = getAdminToken();
      if (!token) return;
      socket.emit(SocketEvents.SESSION_ADMIN_JOIN, { slug, token });
    });

    socket.on(SocketEvents.PLAYER_LIST, (data: { players: Player[] }) => {
      setPlayers(data.players);
    });

    socket.on(SocketEvents.PLAYER_JOINED, (data: { player: Player }) => {
      setPlayers((prev) => {
        if (prev.find((p) => p.id === data.player.id)) return prev;
        return [...prev, data.player];
      });
    });

    socket.on(SocketEvents.PLAYER_LEFT, (data: { playerId: string }) => {
      setPlayers((prev) => prev.filter((p) => p.id !== data.playerId));
    });

    socket.on(SocketEvents.ROUND_START, (data: { round: Round }) => {
      setCurrentRound(data.round);
      setCurrentQuestion(null);
      setAnswers([]);
    });

    socket.on(SocketEvents.ROUND_END, () => {
      setCurrentRound(null);
      setCurrentQuestion(null);
      setRemainingSeconds(0);
      setAnswers([]);
    });

    socket.on(SocketEvents.QUESTION_START, (data: { question: Question }) => {
      setCurrentQuestion(data.question);
      setAnswers([]);
    });

    socket.on(SocketEvents.QUESTION_END, () => {
      setCurrentQuestion(null);
      setRemainingSeconds(0);
    });

    socket.on(SocketEvents.TIMER_SYNC, (data: { remainingSeconds: number }) => {
      setRemainingSeconds(data.remainingSeconds);
    });

    socket.on(SocketEvents.ANSWER_RECEIVED, (data: AnswerReceivedPayload) => {
      setAnswers((prev) => [...prev, data]);
    });

    socket.on(SocketEvents.QUIZ_STARTED, () => {
      setSessionStatus('ACTIVE');
      setCurrentRound(null);
      setCurrentQuestion(null);
    });

    socket.on(SocketEvents.QUIZ_ENDED, (data: QuizEndedPayload) => {
      setSessionStatus('WAITING');
      setSummary(data.summary);
      setCurrentRound(null);
      setCurrentQuestion(null);
      setAnswers([]);
      setRemainingSeconds(0);
    });

    return () => {
      socket.disconnect();
    };
  }, [slug]);

  const copyLink = async () => {
    await navigator.clipboard.writeText(playerUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const addRound = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roundTitle.trim()) return;
    setLoading(true);
    try {
      const round = await api.addRound({ title: roundTitle.trim() });
      setRounds((prev) => [...prev, { ...round, questions: [] }].sort((a, b) => a.order - b.order));
      setRoundTitle('');
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Ошибка');
    } finally {
      setLoading(false);
    }
  };

  const addQuestion = async (e: React.FormEvent, roundId: string) => {
    e.preventDefault();
    if (!questionText.trim()) return;
    setLoading(true);
    try {
      const q = await api.addQuestion({
        roundId,
        text: questionText,
        durationSeconds: duration,
      });
      setRounds((prev) =>
        prev.map((round) =>
          round.id === roundId
            ? { ...round, questions: [...round.questions, q].sort((a, b) => a.order - b.order) }
            : round,
        ),
      );
      setQuestionText('');
      setAddQuestionRoundId(null);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Ошибка');
    } finally {
      setLoading(false);
    }
  };

  const handleStartQuiz = async () => {
    try {
      await api.startQuiz(slug);
      setSessionStatus('ACTIVE');
      setSummary(null);
      setAnswers([]);
      setCurrentRound(null);
      setCurrentQuestion(null);
      setRemainingSeconds(0);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Ошибка');
    }
  };

  const handleEndQuiz = async () => {
    try {
      await api.endQuiz(slug);
      setSessionStatus('WAITING');
      setCurrentRound(null);
      setCurrentQuestion(null);
      setRemainingSeconds(0);
      setAnswers([]);
      const summaryData = await api.getQuizSummary(slug);
      setSummary(summaryData.answers.length > 0 ? summaryData : null);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Ошибка');
    }
  };

  const handleStartRound = async (roundId: string) => {
    try {
      const result = await api.startRound(slug, roundId);
      setCurrentRound(result.round);
      setCurrentQuestion(null);
      setAnswers([]);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Ошибка');
    }
  };

  const handleEndRound = async () => {
    try {
      await api.endRound(slug);
      setCurrentRound(null);
      setCurrentQuestion(null);
      setRemainingSeconds(0);
      setAnswers([]);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Ошибка');
    }
  };

  const handleStartQuestion = async (questionId: string) => {
    try {
      const result = await api.startQuestion(slug, questionId);
      setCurrentQuestion(result.question);
      setAnswers([]);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Ошибка');
    }
  };

  const handleEndQuestion = async () => {
    try {
      await api.endQuestion(slug);
      setCurrentQuestion(null);
      setRemainingSeconds(0);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Ошибка');
    }
  };

  const handleCleanup = async () => {
    const confirmed = window.confirm(
      'Удалить прошлые сессии вместе с их игроками и ответами? Текущая сессия, её данные и банк вопросов сохранятся.',
    );
    if (!confirmed) return;

    setCleanupLoading(true);
    try {
      const result = await api.cleanupPastSessions(slug);
      alert(
        result.deletedSessions === 0
          ? 'Прошлых сессий не найдено'
          : `Удалено сессий: ${result.deletedSessions}`,
      );
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Ошибка');
    } finally {
      setCleanupLoading(false);
    }
  };

  const startEditQuestion = (question: Question) => {
    setEditingQuestionId(question.id);
    setEditText(question.text);
    setEditDuration(question.durationSeconds);
  };

  const cancelEditQuestion = () => {
    setEditingQuestionId(null);
    setEditText('');
    setEditDuration(30);
  };

  const saveEditQuestion = async (questionId: string, roundId: string) => {
    if (!editText.trim()) return;
    try {
      const updated = await api.updateQuestion(questionId, {
        text: editText,
        durationSeconds: editDuration,
      });
      setRounds((prev) =>
        prev.map((round) =>
          round.id === roundId
            ? {
                ...round,
                questions: round.questions
                  .map((q) => (q.id === questionId ? updated : q))
                  .sort((a, b) => a.order - b.order),
              }
            : round,
        ),
      );
      if (currentQuestion?.id === questionId) {
        setCurrentQuestion(updated);
      }
      cancelEditQuestion();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Ошибка');
    }
  };

  const handleDeleteQuestion = async (question: Question) => {
    const confirmed = window.confirm(`Удалить вопрос «${question.text}»?`);
    if (!confirmed) return;
    try {
      await api.deleteQuestion(question.id);
      setRounds((prev) =>
        prev.map((round) =>
          round.id === question.roundId
            ? { ...round, questions: round.questions.filter((q) => q.id !== question.id) }
            : round,
        ),
      );
      if (editingQuestionId === question.id) {
        cancelEditQuestion();
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Ошибка');
    }
  };

  const startEditRound = (round: Round) => {
    setEditingRoundId(round.id);
    setEditRoundTitle(round.title);
  };

  const cancelEditRound = () => {
    setEditingRoundId(null);
    setEditRoundTitle('');
  };

  const saveEditRound = async (roundId: string) => {
    if (!editRoundTitle.trim()) return;
    try {
      const updated = await api.updateRound(roundId, { title: editRoundTitle.trim() });
      setRounds((prev) =>
        prev
          .map((round) => (round.id === roundId ? { ...round, ...updated } : round))
          .sort((a, b) => a.order - b.order),
      );
      if (currentRound?.id === roundId) {
        setCurrentRound((prev) => (prev ? { ...prev, ...updated } : prev));
      }
      cancelEditRound();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Ошибка');
    }
  };

  const handleDeleteRound = async (round: Round) => {
    const confirmed = window.confirm(`Удалить раунд «${round.title}» и все его вопросы?`);
    if (!confirmed) return;
    try {
      await api.deleteRound(round.id);
      setRounds((prev) => prev.filter((r) => r.id !== round.id));
      if (editingRoundId === round.id) {
        cancelEditRound();
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Ошибка');
    }
  };

  const statusLabel =
    sessionStatus === 'WAITING' ? 'Ожидание' : sessionStatus === 'ACTIVE' ? 'Активна' : '';
  const statusBadgeClass =
    sessionStatus === 'ACTIVE'
      ? 'bg-green-100 text-green-800'
      : 'bg-stone-100 text-stone-700';
  const hasQuizControls = sessionStatus === 'WAITING' || sessionStatus === 'ACTIVE';

  const quizControlHint =
    sessionStatus === 'WAITING' && roundsWithQuestions === 0
      ? 'Добавьте хотя бы один раунд с вопросами'
      : sessionStatus === 'ACTIVE' && !currentRound
        ? 'Квиз запущен. Запустите раунд, чтобы начать вопросы.'
        : null;

  const quizControlButtons = (
    <>
      {sessionStatus === 'WAITING' && (
        <button
          onClick={handleStartQuiz}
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
              onClick={handleEndQuestion}
              className="w-full sm:w-auto bg-orange-500 text-white px-4 py-3 rounded-lg hover:bg-orange-600 text-sm font-medium min-h-11"
            >
              Завершить вопрос
            </button>
          )}
          {currentRound && !currentQuestion && (
            <button
              onClick={handleEndRound}
              className="w-full sm:w-auto bg-amber-500 text-white px-4 py-3 rounded-lg hover:bg-amber-600 text-sm font-medium min-h-11"
            >
              Завершить раунд
            </button>
          )}
          <button
            onClick={handleEndQuiz}
            className="w-full sm:w-auto bg-red-500 text-white px-4 py-3 rounded-lg hover:bg-red-600 text-sm font-medium min-h-11"
          >
            Завершить квиз
          </button>
        </>
      )}
    </>
  );

  return (
    <main
      className={`min-h-screen p-3 sm:p-4 md:p-8 max-w-6xl mx-auto ${
        hasQuizControls ? 'pb-32 md:pb-8' : ''
      }`}
    >
      <header className="sticky top-0 z-40 -mx-3 sm:-mx-4 md:mx-0 px-3 sm:px-4 md:px-0 py-3 mb-4 md:mb-8 bg-stone-50/95 backdrop-blur border-b border-stone-200/80 md:static md:bg-transparent md:backdrop-blur-none md:border-0 md:p-0">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-primary-700">
              Управление сессией
            </h1>
            <p className="text-stone-500 mt-1 text-sm truncate">Slug: {slug}</p>
          </div>
          <span
            className={`shrink-0 text-xs font-semibold px-2.5 py-1 rounded-full ${statusBadgeClass}`}
          >
            {statusLabel}
          </span>
        </div>
        {sessionStatus === 'ACTIVE' && currentRound && (
          <p className="text-sm text-stone-600 mt-2 truncate">
            Раунд: <span className="font-medium">{currentRound.title}</span>
          </p>
        )}
      </header>

      {currentQuestion && (
        <section className="bg-primary-100 border border-primary-200 rounded-xl p-4 md:p-6 mb-4 md:mb-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:justify-between sm:items-start">
            <div className="min-w-0">
              <p className="text-sm text-primary-700 font-medium mb-1">Текущий вопрос</p>
              <h3 className="text-lg sm:text-xl font-bold text-stone-900 leading-snug">
                {currentQuestion.text}
              </h3>
            </div>
            <div className="text-4xl sm:text-3xl font-mono font-bold text-primary-700 text-center sm:text-right shrink-0">
              {remainingSeconds}с
            </div>
          </div>
        </section>
      )}

      {currentRound && !currentQuestion && (
        <section className="bg-amber-50 border border-amber-200 rounded-xl p-4 md:p-6 mb-4 md:mb-6">
          <p className="text-sm text-amber-800 font-medium mb-1">Текущий раунд</p>
          <h3 className="text-lg sm:text-xl font-bold text-stone-900">{currentRound.title}</h3>
          <p className="text-sm text-stone-500 mt-2">Запустите вопрос из списка ниже</p>
        </section>
      )}

      <section className="bg-white rounded-xl shadow border border-primary-100 p-4 md:p-6 mb-4 md:mb-6">
        <h2 className="font-semibold text-base sm:text-lg mb-3">Ссылка для игроков</h2>
        <div className="flex flex-col gap-2">
          <input
            readOnly
            value={playerUrl}
            className="w-full border rounded-lg px-3 py-3 bg-gray-50 text-sm truncate"
          />
          <button
            onClick={copyLink}
            className="w-full sm:w-auto sm:self-end bg-primary-500 text-white px-6 py-3 rounded-lg hover:bg-primary-600 font-medium min-h-11"
          >
            {copied ? 'Скопировано!' : 'Копировать ссылку'}
          </button>
        </div>
      </section>

      <div className="grid md:grid-cols-2 gap-4 md:gap-6 mb-4 md:mb-6">
        <section className="bg-white rounded-xl shadow border border-primary-100 p-4 md:p-6">
          <h2 className="font-semibold text-base sm:text-lg mb-3">
            Участники ({players.length})
          </h2>
          {players.length === 0 ? (
            <p className="text-gray-400 text-sm">Пока никто не подключился</p>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {players.map((p) => (
                <li
                  key={p.id}
                  className="inline-flex items-center gap-1.5 text-sm bg-stone-50 border border-stone-200 rounded-full px-3 py-1.5"
                >
                  <span className="w-2 h-2 rounded-full bg-green-400 shrink-0" />
                  <span className="truncate max-w-[10rem] sm:max-w-none">{p.username}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="hidden md:block bg-white rounded-xl shadow border border-primary-100 p-4 md:p-6">
          <h2 className="font-semibold text-lg mb-3">Управление квизом</h2>
          <div className="flex flex-wrap gap-2">{quizControlButtons}</div>
          {quizControlHint && <p className="text-sm text-stone-500 mt-2">{quizControlHint}</p>}
        </section>
      </div>

      <section className="bg-white rounded-xl shadow border border-primary-100 p-4 md:p-6 mb-4 md:mb-6">
        <h2 className="font-semibold text-base sm:text-lg mb-4">Ответы в реальном времени</h2>
        {answers.length === 0 ? (
          <p className="text-gray-400 text-sm">Ответов пока нет</p>
        ) : (
          <>
            <div className="md:hidden space-y-3">
              {answers.map((row) => (
                <div
                  key={row.answer.id}
                  className="border border-stone-200 rounded-lg p-3 bg-stone-50"
                >
                  <p className="font-medium text-sm text-stone-900">{row.player.username}</p>
                  <p className="text-sm text-stone-600 mt-1 break-words">{row.answer.answerText}</p>
                </div>
              ))}
            </div>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-gray-500">
                    <th className="pb-2 pr-4">Игрок</th>
                    <th className="pb-2">Ответ</th>
                  </tr>
                </thead>
                <tbody>
                  {answers.map((row) => (
                    <tr key={row.answer.id} className="border-b last:border-0">
                      <td className="py-2 pr-4 font-medium">{row.player.username}</td>
                      <td className="py-2">{row.answer.answerText}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      <section className="bg-white rounded-xl shadow border border-primary-100 p-4 md:p-6 mb-4 md:mb-6">
        <h2 className="font-semibold text-base sm:text-lg mb-1">Раунды и вопросы</h2>
        <p className="text-sm text-stone-500 mb-4">
          Общий банк для всех сессий. Раунды запускаются вручную во время квиза.
        </p>

        {sessionStatus !== 'ACTIVE' && (
          <form onSubmit={addRound} className="flex flex-col gap-2 mb-6">
            <input
              value={roundTitle}
              onChange={(e) => setRoundTitle(e.target.value)}
              placeholder="Название раунда"
              className="w-full border rounded-lg px-4 py-3"
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full sm:w-auto sm:self-start bg-primary-500 text-white px-4 py-3 rounded-lg hover:bg-primary-600 disabled:opacity-50 font-medium min-h-11"
            >
              Добавить раунд
            </button>
          </form>
        )}

        <div className="space-y-4 md:space-y-6">
          {rounds.length === 0 ? (
            <p className="text-gray-400 text-sm">Раундов пока нет</p>
          ) : (
            rounds.map((round) => (
              <div key={round.id} className="border border-primary-100 rounded-xl p-3 sm:p-4">
                <div className="mb-4">
                  {editingRoundId === round.id && sessionStatus !== 'ACTIVE' ? (
                    <div className="flex flex-col gap-2">
                      <input
                        value={editRoundTitle}
                        onChange={(e) => setEditRoundTitle(e.target.value)}
                        className="w-full border rounded-lg px-3 py-3"
                      />
                      <div className="flex flex-col sm:flex-row gap-2">
                        <button
                          type="button"
                          onClick={() => saveEditRound(round.id)}
                          className="flex-1 text-sm bg-primary-500 text-white px-3 py-3 rounded hover:bg-primary-600 min-h-11"
                        >
                          Сохранить
                        </button>
                        <button
                          type="button"
                          onClick={cancelEditRound}
                          className="flex-1 text-sm border border-stone-300 px-3 py-3 rounded hover:bg-stone-50 min-h-11"
                        >
                          Отмена
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start gap-2">
                      <div className="min-w-0 flex-1">
                        <span className="text-gray-400 text-xs mr-2">Раунд #{round.order}</span>
                        <span className="font-semibold text-base sm:text-lg break-words">
                          {round.title}
                        </span>
                        <span className="text-gray-400 text-xs ml-2">
                          ({round.questions.length} вопр.)
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {sessionStatus === 'ACTIVE' && !currentRound && round.questions.length > 0 && (
                          <button
                            onClick={() => handleStartRound(round.id)}
                            className="text-sm bg-green-600 text-white px-3 py-1.5 rounded hover:bg-green-700 font-medium whitespace-nowrap"
                          >
                            Запустить
                          </button>
                        )}
                        {sessionStatus !== 'ACTIVE' && (
                          <>
                            <button
                              type="button"
                              onClick={() => startEditRound(round)}
                              aria-label="Изменить раунд"
                              className="p-1.5 border border-stone-300 rounded-md hover:bg-stone-50 text-stone-600 flex items-center justify-center"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteRound(round)}
                              aria-label="Удалить раунд"
                              className="p-1.5 bg-red-600 text-white rounded-md hover:bg-red-700 flex items-center justify-center"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <ul className="space-y-2 mb-4">
                  {round.questions.map((q) => (
                    <li
                      key={q.id}
                      className="flex flex-col gap-2 border border-stone-100 rounded-lg p-3 bg-stone-50"
                    >
                      {editingQuestionId === q.id && sessionStatus !== 'ACTIVE' ? (
                        <div className="flex flex-col gap-2">
                          <input
                            value={editText}
                            onChange={(e) => setEditText(e.target.value)}
                            className="w-full border rounded-lg px-3 py-3"
                          />
                          <div className="flex gap-2 items-center">
                            <label className="text-xs text-stone-500 shrink-0 sm:hidden">Сек:</label>
                            <input
                              type="number"
                              min={5}
                              max={300}
                              value={editDuration}
                              onChange={(e) => setEditDuration(Number(e.target.value))}
                              className="w-full sm:w-24 border rounded-lg px-3 py-3"
                              title="Секунды"
                            />
                          </div>
                          <div className="flex flex-col sm:flex-row gap-2">
                            <button
                              type="button"
                              onClick={() => saveEditQuestion(q.id, round.id)}
                              className="flex-1 text-sm bg-primary-500 text-white px-3 py-3 rounded hover:bg-primary-600 min-h-11"
                            >
                              Сохранить
                            </button>
                            <button
                              type="button"
                              onClick={cancelEditQuestion}
                              className="flex-1 text-sm border border-stone-300 px-3 py-3 rounded hover:bg-stone-50 min-h-11"
                            >
                              Отмена
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-start gap-2">
                          <div className="min-w-0 flex-1">
                            <span className="text-gray-400 text-xs mr-2">#{q.order}</span>
                            <span className="break-words">{q.text}</span>
                            <span className="text-gray-400 text-xs ml-2">({q.durationSeconds}с)</span>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {sessionStatus === 'ACTIVE' &&
                              currentRound?.id === round.id &&
                              !currentQuestion && (
                                <button
                                  onClick={() => handleStartQuestion(q.id)}
                                  className="text-sm bg-primary-500 text-white px-3 py-1.5 rounded hover:bg-primary-600 font-medium whitespace-nowrap"
                                >
                                  Запустить
                                </button>
                              )}
                            {sessionStatus !== 'ACTIVE' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => startEditQuestion(q)}
                                  aria-label="Изменить вопрос"
                                  className="p-1.5 border border-stone-300 rounded-md hover:bg-stone-50 text-stone-600 flex items-center justify-center"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteQuestion(q)}
                                  aria-label="Удалить вопрос"
                                  className="p-1.5 bg-red-600 text-white rounded-md hover:bg-red-700 flex items-center justify-center"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>

                {sessionStatus !== 'ACTIVE' && (
                  <>
                    {addQuestionRoundId === round.id ? (
                      <form onSubmit={(e) => addQuestion(e, round.id)} className="flex flex-col gap-2">
                        <input
                          value={questionText}
                          onChange={(e) => setQuestionText(e.target.value)}
                          placeholder="Текст вопроса"
                          className="w-full border rounded-lg px-4 py-3"
                        />
                        <div className="flex gap-2 items-center">
                          <label className="text-xs text-stone-500 shrink-0">Длительность (сек):</label>
                          <input
                            type="number"
                            min={5}
                            max={300}
                            value={duration}
                            onChange={(e) => setDuration(Number(e.target.value))}
                            className="w-full sm:w-24 border rounded-lg px-4 py-3"
                            title="Секунды"
                          />
                        </div>
                        <div className="flex flex-col sm:flex-row gap-2">
                          <button
                            type="submit"
                            disabled={loading}
                            className="flex-1 bg-primary-500 text-white px-4 py-3 rounded-lg hover:bg-primary-600 disabled:opacity-50 font-medium min-h-11"
                          >
                            Добавить
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setAddQuestionRoundId(null);
                              setQuestionText('');
                            }}
                            className="flex-1 border border-stone-300 px-4 py-3 rounded-lg hover:bg-stone-50 min-h-11"
                          >
                            Отмена
                          </button>
                        </div>
                      </form>
                    ) : (
                      <button
                        onClick={() => setAddQuestionRoundId(round.id)}
                        className="w-full sm:w-auto text-sm text-primary-600 hover:text-primary-700 py-2 font-medium"
                      >
                        + Добавить вопрос
                      </button>
                    )}
                  </>
                )}
              </div>
            ))
          )}
        </div>
      </section>

      <section className="bg-white rounded-xl shadow border border-primary-100 p-4 md:p-6 mb-4 md:mb-6">
        <h2 className="font-semibold text-base sm:text-lg mb-2">Очистка данных</h2>
        <p className="text-sm text-gray-500 mb-4">
          Удаляет прошлые сессии вместе с их игроками и ответами. Текущая сессия,
          её данные и общий банк вопросов сохраняются.
        </p>
        <button
          onClick={handleCleanup}
          disabled={cleanupLoading}
          className="w-full sm:w-auto bg-red-600 text-white px-4 py-3 rounded-lg hover:bg-red-700 disabled:opacity-50 text-sm font-medium min-h-11"
        >
          {cleanupLoading ? 'Удаление...' : 'Очистить прошлые сессии'}
        </button>
      </section>

      {summary && (
        <section className="bg-white rounded-xl shadow border border-primary-100 p-4 md:p-6">
          <h2 className="font-semibold text-base sm:text-lg mb-4">Итоговая сводка</h2>
          <div className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-gray-500 mb-4">
            <span>Участников: {summary.players.length}</span>
            <span>Раундов: {summary.rounds.length}</span>
            <span>Вопросов: {summary.questions.length}</span>
            <span>Ответов: {summary.answers.length}</span>
          </div>
          <div className="md:hidden space-y-3">
            {summary.answers.map((a) => {
              const player = summary.players.find((p) => p.id === a.playerId);
              const question = summary.questions.find((q) => q.id === a.questionId);
              return (
                <div key={a.id} className="border border-stone-200 rounded-lg p-3 bg-stone-50">
                  <p className="font-medium text-sm text-stone-900">{player?.username}</p>
                  <p className="text-xs text-stone-500 mt-1 break-words">{question?.text}</p>
                  <p className="text-sm text-stone-700 mt-2 break-words">{a.answerText}</p>
                </div>
              );
            })}
          </div>
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-gray-500">
                  <th className="pb-2 pr-4">Игрок</th>
                  <th className="pb-2 pr-4">Вопрос</th>
                  <th className="pb-2">Ответ</th>
                </tr>
              </thead>
              <tbody>
                {summary.answers.map((a) => {
                  const player = summary.players.find((p) => p.id === a.playerId);
                  const question = summary.questions.find((q) => q.id === a.questionId);
                  return (
                    <tr key={a.id} className="border-b last:border-0">
                      <td className="py-2 pr-4">{player?.username}</td>
                      <td className="py-2 pr-4">{question?.text}</td>
                      <td className="py-2">{a.answerText}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {hasQuizControls && (
        <div className="fixed bottom-0 inset-x-0 z-50 md:hidden bg-white/95 backdrop-blur border-t border-primary-100 shadow-[0_-4px_20px_rgba(0,0,0,0.08)] px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <div className="flex flex-col gap-2 max-w-6xl mx-auto">
            {quizControlButtons}
            {quizControlHint && (
              <p className="text-xs text-stone-500 text-center">{quizControlHint}</p>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
