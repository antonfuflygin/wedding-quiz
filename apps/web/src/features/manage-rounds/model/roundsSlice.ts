import type { StateCreator } from 'zustand';
import type { Question, Round } from '@wedding-quiz/shared';
import { QuestionType } from '@wedding-quiz/shared';
import type { RuntimeState } from '@/features/quiz-control/model/types';
import { api } from '@/shared/api';
import { getErrorMessage } from '@/shared/lib/error';
import {
  buildQuestionOptionsPayload,
  choiceOptionsFromQuestion,
  defaultChoiceOptionTexts,
  validateChoiceOptions,
} from '../lib/questionForm';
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

  setQuestionType: (type, mode) =>
    set((state) => {
      if (mode === 'add') {
        return {
          editor: {
            ...state.editor,
            questionType: type,
            questionOptions:
              type === QuestionType.CHOICE ? defaultChoiceOptionTexts() : state.editor.questionOptions,
          },
        };
      }
      return {
        editor: {
          ...state.editor,
          editQuestionType: type,
          editQuestionOptions:
            type === QuestionType.CHOICE
              ? choiceOptionsFromQuestion(
                  state.editor.editQuestionOptions.map((text) => ({ text })),
                )
              : state.editor.editQuestionOptions,
        },
      };
    }),

  setQuestionOption: (index, value, mode) =>
    set((state) => {
      const key = mode === 'add' ? 'questionOptions' : 'editQuestionOptions';
      const options = [...state.editor[key]];
      options[index] = value;
      return { editor: { ...state.editor, [key]: options } };
    }),

  addQuestionOption: (mode) =>
    set((state) => {
      const key = mode === 'add' ? 'questionOptions' : 'editQuestionOptions';
      return { editor: { ...state.editor, [key]: [...state.editor[key], ''] } };
    }),

  removeQuestionOption: (index, mode) =>
    set((state) => {
      const key = mode === 'add' ? 'questionOptions' : 'editQuestionOptions';
      if (state.editor[key].length <= 2) return state;
      return {
        editor: {
          ...state.editor,
          [key]: state.editor[key].filter((_, i) => i !== index),
        },
      };
    }),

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
    const validationError = validateChoiceOptions(editor.questionType, editor.questionOptions);
    if (validationError) {
      alert(validationError);
      return;
    }
    set({ loading: true });
    try {
      const q = await api.addQuestion({
        roundId,
        text: editor.questionText,
        durationSeconds: editor.duration,
        type: editor.questionType,
        imageUrl: editor.questionImageUrl,
        hideTextFromPlayers: editor.hideTextFromPlayers,
        options: buildQuestionOptionsPayload(editor.questionType, editor.questionOptions),
      });
      set((state) => ({
        rounds: state.rounds.map((round) =>
          round.id === roundId
            ? { ...round, questions: [...round.questions, q].sort((a, b) => a.order - b.order) }
            : round,
        ),
        editor: {
          ...defaultEditorState(),
          roundTitle: state.editor.roundTitle,
          editingRoundId: state.editor.editingRoundId,
          editRoundTitle: state.editor.editRoundTitle,
        },
      }));
    } catch (err) {
      alert(getErrorMessage(err));
    } finally {
      set({ loading: false });
    }
  },

  cancelAddQuestion: () =>
    set((state) => ({
      editor: {
        ...state.editor,
        addQuestionRoundId: null,
        questionText: '',
        questionType: QuestionType.TEXT,
        questionOptions: defaultChoiceOptionTexts(),
        questionImageUrl: null,
        hideTextFromPlayers: false,
        duration: 30,
      },
    })),

  startEditQuestion: (question) =>
    set((state) => ({
      editor: {
        ...state.editor,
        editingQuestionId: question.id,
        editText: question.text,
        editDuration: question.durationSeconds,
        editQuestionType: question.type,
        editQuestionOptions:
          question.type === QuestionType.CHOICE
            ? choiceOptionsFromQuestion(question.options)
            : defaultChoiceOptionTexts(),
        editQuestionImageUrl: question.imageUrl,
        editHideTextFromPlayers: question.hideTextFromPlayers,
      },
    })),

  cancelEditQuestion: () =>
    set((state) => ({
      editor: {
        ...state.editor,
        editingQuestionId: null,
        editText: '',
        editDuration: 30,
        editQuestionType: QuestionType.TEXT,
        editQuestionOptions: defaultChoiceOptionTexts(),
        editQuestionImageUrl: null,
        editHideTextFromPlayers: false,
      },
    })),

  saveEditQuestion: async (questionId, roundId) => {
    const { editor, currentQuestion } = get();
    if (!editor.editText.trim()) return;
    const validationError = validateChoiceOptions(editor.editQuestionType, editor.editQuestionOptions);
    if (validationError) {
      alert(validationError);
      return;
    }
    try {
      const updated = await api.updateQuestion(questionId, {
        text: editor.editText,
        durationSeconds: editor.editDuration,
        type: editor.editQuestionType,
        imageUrl: editor.editQuestionImageUrl,
        hideTextFromPlayers: editor.editHideTextFromPlayers,
        options: buildQuestionOptionsPayload(editor.editQuestionType, editor.editQuestionOptions),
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
          editQuestionType: QuestionType.TEXT,
          editQuestionOptions: defaultChoiceOptionTexts(),
          editQuestionImageUrl: null,
          editHideTextFromPlayers: false,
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
            ? {
                ...state.editor,
                editingQuestionId: null,
                editText: '',
                editDuration: 30,
                editQuestionType: QuestionType.TEXT,
                editQuestionOptions: defaultChoiceOptionTexts(),
                editQuestionImageUrl: null,
                editHideTextFromPlayers: false,
              }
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
