'use client';

import { useState } from 'react';
import type { Question, Round, RoundWithQuestions } from '@wedding-quiz/shared';
import { api } from '@/shared/api';
import { getErrorMessage } from '@/shared/lib/error';
import type { ManageRoundsSyncRef } from './types';

export function useManageRounds(syncRef: ManageRoundsSyncRef) {
  const [rounds, setRounds] = useState<RoundWithQuestions[]>([]);
  const [roundTitle, setRoundTitle] = useState('');
  const [questionText, setQuestionText] = useState('');
  const [duration, setDuration] = useState(30);
  const [addQuestionRoundId, setAddQuestionRoundId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(null);
  const [editingRoundId, setEditingRoundId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [editDuration, setEditDuration] = useState(30);
  const [editRoundTitle, setEditRoundTitle] = useState('');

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
      const { currentQuestion, setCurrentQuestion } = syncRef.current;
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
      const { currentRound, setCurrentRound } = syncRef.current;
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
    rounds,
    setRounds,
    roundTitle,
    setRoundTitle,
    questionText,
    setQuestionText,
    duration,
    setDuration,
    addQuestionRoundId,
    setAddQuestionRoundId,
    loading,
    editingQuestionId,
    editingRoundId,
    editText,
    setEditText,
    editDuration,
    setEditDuration,
    editRoundTitle,
    setEditRoundTitle,
    addRound,
    addQuestion,
    cancelAddQuestion,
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
