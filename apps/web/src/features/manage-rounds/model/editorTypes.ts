import type { FormEvent } from 'react';
import type { Question, Round, RoundWithQuestions } from '@wedding-quiz/shared';

export type RoundsEditorState = {
  roundTitle: string;
  editingRoundId: string | null;
  editingQuestionId: string | null;
  addQuestionRoundId: string | null;
  editRoundTitle: string;
  editText: string;
  editDuration: number;
  questionText: string;
  duration: number;
};

export const defaultEditorState = (): RoundsEditorState => ({
  roundTitle: '',
  editingRoundId: null,
  editingQuestionId: null,
  addQuestionRoundId: null,
  editRoundTitle: '',
  editText: '',
  editDuration: 30,
  questionText: '',
  duration: 30,
});

export type RoundsState = {
  rounds: RoundWithQuestions[];
  loading: boolean;
  editor: RoundsEditorState;
};

export type RoundsActions = {
  setEditorField: <K extends keyof RoundsEditorState>(key: K, value: RoundsEditorState[K]) => void;
  addRound: (e: FormEvent) => Promise<void>;
  addQuestion: (e: FormEvent, roundId: string) => Promise<void>;
  cancelAddQuestion: () => void;
  startEditQuestion: (question: Question) => void;
  cancelEditQuestion: () => void;
  saveEditQuestion: (questionId: string, roundId: string) => Promise<void>;
  handleDeleteQuestion: (question: Question) => Promise<void>;
  startEditRound: (round: Round) => void;
  cancelEditRound: () => void;
  saveEditRound: (roundId: string) => Promise<void>;
  handleDeleteRound: (round: Round) => Promise<void>;
};

export type RoundsSlice = RoundsState & RoundsActions;
