import type { FormEvent } from 'react';
import type { Question, Round, RoundWithQuestions } from '@wedding-quiz/shared';
import { QuestionType } from '@wedding-quiz/shared';
import { choiceOptionsFromQuestion, defaultChoiceOptionTexts } from '../lib/questionForm';

export type RoundsEditorState = {
  roundTitle: string;
  editingRoundId: string | null;
  editingQuestionId: string | null;
  addQuestionRoundId: string | null;
  editRoundTitle: string;
  editText: string;
  editDuration: number;
  editQuestionType: QuestionType;
  editQuestionOptions: string[];
  editQuestionImageUrl: string | null;
  editHideTextFromPlayers: boolean;
  questionText: string;
  duration: number;
  questionType: QuestionType;
  questionOptions: string[];
  questionImageUrl: string | null;
  hideTextFromPlayers: boolean;
};

export const defaultEditorState = (): RoundsEditorState => ({
  roundTitle: '',
  editingRoundId: null,
  editingQuestionId: null,
  addQuestionRoundId: null,
  editRoundTitle: '',
  editText: '',
  editDuration: 30,
  editQuestionType: QuestionType.TEXT,
  editQuestionOptions: defaultChoiceOptionTexts(),
  editQuestionImageUrl: null,
  editHideTextFromPlayers: false,
  questionText: '',
  duration: 30,
  questionType: QuestionType.TEXT,
  questionOptions: defaultChoiceOptionTexts(),
  questionImageUrl: null,
  hideTextFromPlayers: false,
});

export type RoundsState = {
  rounds: RoundWithQuestions[];
  loading: boolean;
  editor: RoundsEditorState;
};

export type RoundsActions = {
  setEditorField: <K extends keyof RoundsEditorState>(key: K, value: RoundsEditorState[K]) => void;
  setQuestionType: (type: QuestionType, mode: 'add' | 'edit') => void;
  setQuestionOption: (index: number, value: string, mode: 'add' | 'edit') => void;
  addQuestionOption: (mode: 'add' | 'edit') => void;
  removeQuestionOption: (index: number, mode: 'add' | 'edit') => void;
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
