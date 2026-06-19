import type { AnswerRow } from '@/entities/answer';

export type AnswersState = {
  answers: AnswerRow[];
};

export type AnswersActions = {
  clearAnswers: () => void;
  addAnswer: (row: AnswerRow) => void;
};

export type AnswersSlice = AnswersState & AnswersActions;
