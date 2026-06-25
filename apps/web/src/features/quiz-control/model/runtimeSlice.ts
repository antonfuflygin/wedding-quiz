import type { StateCreator } from 'zustand';
import type { Question, Round } from '@wedding-quiz/shared';
import type { AnswersActions } from '@/features/live-answers/model/types';
import type { RoundsState } from '@/features/manage-rounds/model/editorTypes';
import type { RoundSummaryActions } from '@/features/round-summary';
import { normalizeSessionStatus } from '@/entities/session';
import { api } from '@/shared/api';
import { getErrorMessage } from '@/shared/lib/error';
import type { QuizSummary, RuntimeSlice } from './types';

type RuntimeStore = RuntimeSlice &
  AnswersActions &
  Pick<RoundsState, 'rounds'> &
  Pick<
    RoundSummaryActions,
    'clearRoundSummaries' | 'loadRoundSummary' | 'loadAllRoundSummaries'
  >;

export const createRuntimeSlice =
  (slug: string): StateCreator<RuntimeStore, [], [], RuntimeSlice> =>
  (set, get) => ({
    slug,
    socket: null,
    players: [],
    sessionStatus: 'WAITING',
    currentRound: null,
    currentQuestion: null,
    activeRound: null,
    activeQuestion: null,
    roundAutoPlay: false,
    remainingSeconds: 0,
    summary: null,

    setSocket: (socket) => set({ socket }),

    loadData: async () => {
      const [session, rs, pls] = await Promise.all([
        api.getSession(slug),
        api.getRounds(),
        api.getPlayers(slug),
      ]);
      const status = normalizeSessionStatus(session.status);
      const remainingSeconds =
        session.questionEndsAt && status === 'ACTIVE'
          ? Math.max(
              0,
              Math.ceil((new Date(session.questionEndsAt).getTime() - Date.now()) / 1000),
            )
          : 0;

      let summary: QuizSummary | null = null;
      if (status === 'WAITING') {
        try {
          const summaryData = await api.getQuizSummary(slug);
          summary = summaryData.answers.length > 0 ? summaryData : null;
        } catch {
          summary = null;
        }
      }

      set({
        sessionStatus: status,
        rounds: rs,
        players: pls,
        currentRound: status === 'ACTIVE' ? session.currentRound : null,
        currentQuestion: status === 'ACTIVE' ? session.currentQuestion : null,
        activeRound: session.activeRound,
        activeQuestion: session.activeQuestion,
        remainingSeconds,
        summary,
      });

      if (status === 'ACTIVE' || summary) {
        await get().loadAllRoundSummaries();
      } else {
        get().clearRoundSummaries();
      }
    },

    setPlayerList: (players) => set({ players }),

    playerJoined: (player) =>
      set((state) => {
        if (state.players.find((p) => p.id === player.id)) return state;
        return { players: [...state.players, player] };
      }),

    playerLeft: (playerId) =>
      set((state) => ({ players: state.players.filter((p) => p.id !== playerId) })),

    roundStarted: (round) => {
      get().clearAnswers();
      set({ currentRound: round, activeRound: round, currentQuestion: null });
    },

    roundEnded: (payload) => {
      get().clearAnswers();
      set({
        currentRound: null,
        currentQuestion: null,
        remainingSeconds: 0,
        roundAutoPlay: false,
        activeRound: payload?.activeRound ?? get().activeRound,
        activeQuestion: payload?.activeQuestion ?? get().activeQuestion,
      });
      if (payload?.roundId) {
        void get().loadRoundSummary(payload.roundId);
      }
    },

    questionStarted: (question) => {
      get().clearAnswers();
      set({ currentQuestion: question, activeQuestion: question });
    },

    questionEnded: (payload) => {
      const roundId = get().currentQuestion?.roundId;
      set({
        currentQuestion: null,
        remainingSeconds: 0,
        activeQuestion: payload?.activeQuestion ?? get().activeQuestion,
      });
      if (roundId) {
        void get().loadRoundSummary(roundId);
      }
    },

    timerSync: (remainingSeconds) => set({ remainingSeconds }),

    quizStarted: () => {
      get().clearRoundSummaries();
      set({ sessionStatus: 'ACTIVE', summary: null });
      void get().loadAllRoundSummaries();
    },

    quizEnded: (summary: QuizSummary) => {
      get().clearAnswers();
      set({
        sessionStatus: 'WAITING',
        summary,
        currentRound: null,
        currentQuestion: null,
        remainingSeconds: 0,
        roundAutoPlay: false,
      });
      void get().loadAllRoundSummaries();
    },

    handleStartQuiz: async () => {
      try {
        const result = await api.startQuiz(slug);
        get().clearAnswers();
        get().clearRoundSummaries();
        set({
          sessionStatus: 'ACTIVE',
          summary: null,
          currentRound: result.round ?? null,
          currentQuestion: result.question ?? null,
          activeRound: result.round ?? null,
          activeQuestion: result.question ?? null,
          remainingSeconds: result.durationSeconds ?? 0,
          roundAutoPlay: result.autoAdvance,
        });
        await get().loadAllRoundSummaries();
      } catch (err) {
        alert(getErrorMessage(err));
      }
    },

    handleEndQuiz: async () => {
      try {
        await api.endQuiz(slug);
        get().clearAnswers();
        const [summaryData, session] = await Promise.all([
          api.getQuizSummary(slug),
          api.getSession(slug),
        ]);
        set({
          sessionStatus: 'WAITING',
          currentRound: null,
          currentQuestion: null,
          remainingSeconds: 0,
          roundAutoPlay: false,
          summary: summaryData.answers.length > 0 ? summaryData : null,
          activeRound: session.activeRound,
          activeQuestion: session.activeQuestion,
        });
        await get().loadAllRoundSummaries();
      } catch (err) {
        alert(getErrorMessage(err));
      }
    },

    handleStartRound: async (roundId) => {
      try {
        const result = await api.startRound(slug, roundId);
        get().clearAnswers();
        set({
          currentRound: result.round,
          currentQuestion: result.question,
          activeRound: result.round,
          activeQuestion: result.question,
          remainingSeconds: result.durationSeconds,
          roundAutoPlay: true,
        });
      } catch (err) {
        alert(getErrorMessage(err));
      }
    },

    handleEndRound: async () => {
      try {
        const result = await api.endRound(slug);
        get().clearAnswers();
        set({
          currentRound: null,
          currentQuestion: null,
          remainingSeconds: 0,
          roundAutoPlay: false,
          activeRound: result.activeRound ?? null,
          activeQuestion: result.activeQuestion ?? null,
        });
        await get().loadRoundSummary(result.roundId);
      } catch (err) {
        alert(getErrorMessage(err));
      }
    },

    handleStartQuestion: async (questionId) => {
      try {
        const result = await api.startQuestion(slug, questionId);
        get().clearAnswers();
        set({
          currentRound: result.round,
          currentQuestion: result.question,
          activeRound: result.round,
          activeQuestion: result.question,
          remainingSeconds: result.durationSeconds,
          roundAutoPlay: false,
        });
      } catch (err) {
        alert(getErrorMessage(err));
      }
    },

    handleEndQuestion: async () => {
      try {
        const roundId = get().currentQuestion?.roundId;
        const result = await api.endQuestion(slug);
        if (result.nextQuestionStart) {
          get().clearAnswers();
          set({
            currentQuestion: result.nextQuestionStart.question,
            activeQuestion: result.nextQuestionStart.question,
            remainingSeconds: result.nextQuestionStart.durationSeconds,
          });
          if (roundId) await get().loadRoundSummary(roundId);
          return;
        }
        if (result.roundEnded) {
          get().clearAnswers();
          set({
            currentRound: null,
            currentQuestion: null,
            remainingSeconds: 0,
            roundAutoPlay: false,
            activeRound: result.roundEnded.activeRound ?? null,
            activeQuestion: result.roundEnded.activeQuestion ?? null,
          });
          await get().loadRoundSummary(result.roundEnded.roundId);
          return;
        }
        set({
          currentQuestion: null,
          remainingSeconds: 0,
          activeQuestion: result.activeQuestion ?? null,
        });
        if (roundId) await get().loadRoundSummary(roundId);
      } catch (err) {
        alert(getErrorMessage(err));
      }
    },

    handleSetActivePosition: async (roundId, questionId) => {
      try {
        const result = await api.setActivePosition(slug, roundId, questionId);
        set({
          activeRound: result.activeRound,
          activeQuestion: result.activeQuestion,
        });
      } catch (err) {
        alert(getErrorMessage(err));
      }
    },
  });
