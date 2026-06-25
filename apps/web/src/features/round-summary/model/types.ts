import type { RoundSummary } from '@wedding-quiz/shared';

export type RoundSummaryState = {
  roundSummaries: Record<string, RoundSummary>;
};

export type RoundSummaryActions = {
  clearRoundSummaries: () => void;
  loadRoundSummary: (roundId: string) => Promise<void>;
  loadAllRoundSummaries: () => Promise<void>;
  setAnswerScore: (answerId: string, score: number | null) => Promise<void>;
};

export type RoundSummarySlice = RoundSummaryState & RoundSummaryActions;
