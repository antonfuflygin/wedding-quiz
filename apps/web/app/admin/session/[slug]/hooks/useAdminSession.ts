'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  SocketEvents,
  type Question,
  type QuizEndedPayload,
  type AnswerReceivedPayload,
  type Player,
  type Round,
  type RoundWithQuestions,
} from '@wedding-quiz/shared';
import type { AnswerRow } from '@/entities/answer';
import { normalizeSessionStatus } from '@/entities/session';
import { api } from '@/shared/api';
import { getAdminToken } from '@/shared/lib/auth';
import { getErrorMessage } from '@/shared/lib/error';
import { createSocket } from '@/shared/lib/socket';

export function useAdminSession(slug: string) {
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
    const socket = createSocket();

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
      alert(getErrorMessage(err));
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
      alert(getErrorMessage(err));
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
      setAnswers([]);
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
      setAnswers([]);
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
      setAnswers([]);
    } catch (err) {
      alert(getErrorMessage(err));
    }
  };

  const handleStartQuestion = async (questionId: string) => {
    try {
      const result = await api.startQuestion(slug, questionId);
      setCurrentQuestion(result.question);
      setAnswers([]);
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
      alert(getErrorMessage(err));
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
      alert(getErrorMessage(err));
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
      alert(getErrorMessage(err));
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
      alert(getErrorMessage(err));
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
      alert(getErrorMessage(err));
    }
  };

  const cancelAddQuestion = () => {
    setAddQuestionRoundId(null);
    setQuestionText('');
  };

  return {
    slug,
    playerUrl,
    players,
    rounds,
    answers,
    currentRound,
    currentQuestion,
    remainingSeconds,
    sessionStatus,
    summary,
    roundTitle,
    setRoundTitle,
    questionText,
    setQuestionText,
    duration,
    setDuration,
    addQuestionRoundId,
    setAddQuestionRoundId,
    loading,
    cleanupLoading,
    copied,
    editingQuestionId,
    editingRoundId,
    editText,
    setEditText,
    editDuration,
    setEditDuration,
    editRoundTitle,
    setEditRoundTitle,
    roundsWithQuestions,
    copyLink,
    addRound,
    addQuestion,
    cancelAddQuestion,
    handleStartQuiz,
    handleEndQuiz,
    handleStartRound,
    handleEndRound,
    handleStartQuestion,
    handleEndQuestion,
    handleCleanup,
    startEditQuestion,
    cancelEditQuestion,
    saveEditQuestion,
    handleDeleteQuestion,
    startEditRound,
    cancelEditRound,
    saveEditRound,
    handleDeleteRound,
  };
}

export type AdminSessionState = ReturnType<typeof useAdminSession>;
