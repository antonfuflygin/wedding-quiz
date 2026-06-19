import type { StateCreator } from 'zustand';
import type { AnswerRow } from '@/entities/answer';
import type { AnswersSlice } from './types';

export const createAnswersSlice: StateCreator<AnswersSlice, [], [], AnswersSlice> = (set) => ({
  answers: [],

  clearAnswers: () => set({ answers: [] }),

  addAnswer: (row: AnswerRow) => set((state) => ({ answers: [...state.answers, row] })),
});
