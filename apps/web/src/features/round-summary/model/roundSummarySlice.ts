import type { StateCreator } from 'zustand';
import type { RoundWithQuestions } from '@wedding-quiz/shared';
import { api } from '@/shared/api';
import { getErrorMessage } from '@/shared/lib/error';
import type { QuizSummary } from '@/features/quiz-control';
import type { RoundSummarySlice } from './types';

type RoundSummaryStore = RoundSummarySlice & {
  slug: string;
  rounds: RoundWithQuestions[];
  summary: QuizSummary | null;
};

export const createRoundSummarySlice =
  (slug: string): StateCreator<RoundSummaryStore, [], [], RoundSummarySlice> =>
  (set, get) => ({
    roundSummaries: {},

    clearRoundSummaries: () => set({ roundSummaries: {} }),

    loadRoundSummary: async (roundId) => {
      try {
        const summary = await api.getRoundSummary(slug, roundId);
        set((state) => ({
          roundSummaries: { ...state.roundSummaries, [roundId]: summary },
        }));
      } catch (err) {
        console.error(getErrorMessage(err));
      }
    },

    loadAllRoundSummaries: async () => {
      const { rounds } = get();
      if (rounds.length === 0) return;

      const summaries = await Promise.all(
        rounds.map((round) => api.getRoundSummary(slug, round.id).catch(() => null)),
      );

      const roundSummaries: Record<string, NonNullable<(typeof summaries)[number]>> = {};
      for (const summary of summaries) {
        if (summary) {
          roundSummaries[summary.round.id] = summary;
        }
      }
      set({ roundSummaries });
    },

    setAnswerScore: async (answerId, score) => {
      try {
        const answer = await api.setAnswerScore(slug, answerId, score);
        set((state) => ({
          roundSummaries: Object.fromEntries(
            Object.entries(state.roundSummaries).map(([roundId, summary]) => [
              roundId,
              {
                ...summary,
                rows: summary.rows.map((row) =>
                  row.answer.id === answerId ? { ...row, answer } : row,
                ),
              },
            ]),
          ),
          summary: state.summary
            ? {
                ...state.summary,
                answers: state.summary.answers.map((a) =>
                  a.id === answerId ? answer : a,
                ),
              }
            : null,
        }));
      } catch (err) {
        alert(getErrorMessage(err));
      }
    },
  });
