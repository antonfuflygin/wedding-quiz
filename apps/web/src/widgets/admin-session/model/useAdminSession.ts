'use client';

import { useShallow } from 'zustand/react/shallow';
import type { RoundsEditorState } from '@/features/manage-rounds';
import type { AdminSessionStore } from './store';
import { useAdminSessionStore } from './useAdminSessionStore';

function editorView(editor: RoundsEditorState, setEditorField: AdminSessionStore['setEditorField']) {
  return {
    roundTitle: editor.roundTitle,
    setRoundTitle: (value: string) => setEditorField('roundTitle', value),
    editingRoundId: editor.editingRoundId,
    editingQuestionId: editor.editingQuestionId,
    editRoundTitle: editor.editRoundTitle,
    setEditRoundTitle: (value: string) => setEditorField('editRoundTitle', value),
    editText: editor.editText,
    setEditText: (value: string) => setEditorField('editText', value),
    editDuration: editor.editDuration,
    setEditDuration: (value: number) => setEditorField('editDuration', value),
    addQuestionRoundId: editor.addQuestionRoundId,
    setAddQuestionRoundId: (value: string | null) => setEditorField('addQuestionRoundId', value),
    questionText: editor.questionText,
    setQuestionText: (value: string) => setEditorField('questionText', value),
    duration: editor.duration,
    setDuration: (value: number) => setEditorField('duration', value),
  };
}

export function useAdminSession(_slug: string) {
  const store = useAdminSessionStore(
    useShallow((s) => ({
      slug: s.slug,
      players: s.players,
      currentRound: s.currentRound,
      currentQuestion: s.currentQuestion,
      remainingSeconds: s.remainingSeconds,
      sessionStatus: s.sessionStatus,
      summary: s.summary,
      answers: s.answers,
      rounds: s.rounds,
      loading: s.loading,
      editor: s.editor,
      playerUrl: s.playerUrl,
      copied: s.copied,
      cleanupLoading: s.cleanupLoading,
      setEditorField: s.setEditorField,
      handleStartQuiz: s.handleStartQuiz,
      handleEndQuiz: s.handleEndQuiz,
      handleStartRound: s.handleStartRound,
      handleEndRound: s.handleEndRound,
      handleStartQuestion: s.handleStartQuestion,
      handleEndQuestion: s.handleEndQuestion,
      addRound: s.addRound,
      addQuestion: s.addQuestion,
      cancelAddQuestion: s.cancelAddQuestion,
      startEditQuestion: s.startEditQuestion,
      cancelEditQuestion: s.cancelEditQuestion,
      saveEditQuestion: s.saveEditQuestion,
      handleDeleteQuestion: s.handleDeleteQuestion,
      startEditRound: s.startEditRound,
      cancelEditRound: s.cancelEditRound,
      saveEditRound: s.saveEditRound,
      handleDeleteRound: s.handleDeleteRound,
      copyLink: s.copyLink,
      handleCleanup: s.handleCleanup,
    })),
  );

  const { editor, setEditorField, rounds, ...rest } = store;

  return {
    ...rest,
    ...editorView(editor, setEditorField),
    rounds,
    roundsWithQuestions: rounds.filter((round) => round.questions.length > 0).length,
  };
}

export type AdminSessionViewState = ReturnType<typeof useAdminSession>;
