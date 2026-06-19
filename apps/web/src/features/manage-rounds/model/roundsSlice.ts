import type { StateCreator } from 'zustand';
import type { Question, Round } from '@wedding-quiz/shared';
import type { RuntimeState } from '@/features/quiz-control/model/types';
import { api } from '@/shared/api';
import { getErrorMessage } from '@/shared/lib/error';
import { defaultEditorState, type RoundsSlice } from './editorTypes';

type RoundsStore = RoundsSlice & Pick<RuntimeState, 'currentRound' | 'currentQuestion'>;

export const createRoundsSlice: StateCreator<RoundsStore, [], [], RoundsSlice> = (set, get) => ({
  rounds: [],
  loading: false,
  editor: defaultEditorState(),

  setEditorField: (key, value) =>
    set((state) => ({
      editor: { ...state.editor, [key]: value },
    })),

  addRound: async (e) => {
    e.preventDefault();
    const { editor } = get();
    if (!editor.roundTitle.trim()) return;
    set({ loading: true });
    try {
      const round = await api.addRound({ title: editor.roundTitle.trim() });
      set((state) => ({
        rounds: [...state.rounds, { ...round, questions: [] }].sort((a, b) => a.order - b.order),
        editor: { ...state.editor, roundTitle: '' },
      }));
    } catch (err) {
      alert(getErrorMessage(err));
    } finally {
      set({ loading: false });
    }
  },

  addQuestion: async (e, roundId) => {
    e.preventDefault();
    const { editor } = get();
    if (!editor.questionText.trim()) return;
    set({ loading: true });
    try {
      const q = await api.addQuestion({
        roundId,
        text: editor.questionText,
        durationSeconds: editor.duration,
      });
      set((state) => ({
        rounds: state.rounds.map((round) =>
          round.id === roundId
            ? { ...round, questions: [...round.questions, q].sort((a, b) => a.order - b.order) }
            : round,
        ),
        editor: { ...state.editor, questionText: '', addQuestionRoundId: null },
      }));
    } catch (err) {
      alert(getErrorMessage(err));
    } finally {
      set({ loading: false });
    }
  },

  cancelAddQuestion: () =>
    set((state) => ({
      editor: { ...state.editor, addQuestionRoundId: null, questionText: '' },
    })),

  startEditQuestion: (question) =>
    set((state) => ({
      editor: {
        ...state.editor,
        editingQuestionId: question.id,
        editText: question.text,
        editDuration: question.durationSeconds,
      },
    })),

  cancelEditQuestion: () =>
    set((state) => ({
      editor: {
        ...state.editor,
        editingQuestionId: null,
        editText: '',
        editDuration: 30,
      },
    })),

  saveEditQuestion: async (questionId, roundId) => {
    const { editor, currentQuestion } = get();
    if (!editor.editText.trim()) return;
    try {
      const updated = await api.updateQuestion(questionId, {
        text: editor.editText,
        durationSeconds: editor.editDuration,
      });
      set((state) => ({
        rounds: state.rounds.map((round) =>
          round.id === roundId
            ? {
                ...round,
                questions: round.questions
                  .map((q) => (q.id === questionId ? updated : q))
                  .sort((a, b) => a.order - b.order),
              }
            : round,
        ),
        currentQuestion: currentQuestion?.id === questionId ? updated : state.currentQuestion,
        editor: {
          ...state.editor,
          editingQuestionId: null,
          editText: '',
          editDuration: 30,
        },
      }));
    } catch (err) {
      alert(getErrorMessage(err));
    }
  },

  handleDeleteQuestion: async (question) => {
    const confirmed = window.confirm(`Удалить вопрос «${question.text}»?`);
    if (!confirmed) return;
    const { editor } = get();
    try {
      await api.deleteQuestion(question.id);
      set((state) => ({
        rounds: state.rounds.map((round) =>
          round.id === question.roundId
            ? { ...round, questions: round.questions.filter((q) => q.id !== question.id) }
            : round,
        ),
        editor:
          editor.editingQuestionId === question.id
            ? { ...state.editor, editingQuestionId: null, editText: '', editDuration: 30 }
            : state.editor,
      }));
    } catch (err) {
      alert(getErrorMessage(err));
    }
  },

  startEditRound: (round) =>
    set((state) => ({
      editor: {
        ...state.editor,
        editingRoundId: round.id,
        editRoundTitle: round.title,
      },
    })),

  cancelEditRound: () =>
    set((state) => ({
      editor: { ...state.editor, editingRoundId: null, editRoundTitle: '' },
    })),

  saveEditRound: async (roundId) => {
    const { editor, currentRound } = get();
    if (!editor.editRoundTitle.trim()) return;
    try {
      const updated = await api.updateRound(roundId, { title: editor.editRoundTitle.trim() });
      set((state) => ({
        rounds: state.rounds
          .map((round) => (round.id === roundId ? { ...round, ...updated } : round))
          .sort((a, b) => a.order - b.order),
        currentRound:
          currentRound?.id === roundId && state.currentRound
            ? { ...state.currentRound, ...updated }
            : state.currentRound,
        editor: { ...state.editor, editingRoundId: null, editRoundTitle: '' },
      }));
    } catch (err) {
      alert(getErrorMessage(err));
    }
  },

  handleDeleteRound: async (round) => {
    const confirmed = window.confirm(`Удалить раунд «${round.title}» и все его вопросы?`);
    if (!confirmed) return;
    const { editor } = get();
    try {
      await api.deleteRound(round.id);
      set((state) => ({
        rounds: state.rounds.filter((r) => r.id !== round.id),
        editor:
          editor.editingRoundId === round.id
            ? { ...state.editor, editingRoundId: null, editRoundTitle: '' }
            : state.editor,
      }));
    } catch (err) {
      alert(getErrorMessage(err));
    }
  },
});
