import type { AnswersSlice } from '@/features/live-answers';
import type { RoundsSlice } from '@/features/manage-rounds';
import type { RuntimeSlice } from '@/features/quiz-control';
import type { RoundSummarySlice } from '@/features/round-summary';
import type { MiscSlice } from './miscSlice';

export type AdminSessionStore = RuntimeSlice &
  AnswersSlice &
  RoundsSlice &
  RoundSummarySlice &
  MiscSlice;

export type { AnswersActions, AnswersSlice, AnswersState } from '@/features/live-answers';
export type {
  RoundsActions,
  RoundsEditorState,
  RoundsSlice,
  RoundsState,
} from '@/features/manage-rounds';
export type {
  QuizSummary,
  RuntimeActions,
  RuntimeSlice,
  RuntimeState,
  SessionStatus,
} from '@/features/quiz-control';
export { defaultEditorState } from '@/features/manage-rounds';
export type { MiscActions, MiscSlice, MiscState } from './miscSlice';
export type {
  RoundSummaryActions,
  RoundSummarySlice,
  RoundSummaryState,
} from '@/features/round-summary';
