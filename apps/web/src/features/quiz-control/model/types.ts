import type { Player, Question, QuizEndedPayload, Round } from '@wedding-quiz/shared';
import type { Socket } from 'socket.io-client';

export type SessionStatus = string;

export type QuizSummary = QuizEndedPayload['summary'];

export type RuntimeState = {
  slug: string;
  socket: Socket | null;
  players: Player[];
  sessionStatus: SessionStatus;
  currentRound: Round | null;
  currentQuestion: Question | null;
  activeRound: Round | null;
  activeQuestion: Question | null;
  roundAutoPlay: boolean;
  remainingSeconds: number;
  summary: QuizSummary | null;
};

export type RuntimeActions = {
  setSocket: (socket: Socket | null) => void;
  loadData: () => Promise<void>;
  setPlayerList: (players: Player[]) => void;
  playerJoined: (player: Player) => void;
  playerLeft: (playerId: string) => void;
  roundStarted: (round: Round) => void;
  roundEnded: (payload?: {
    roundId?: string;
    activeRound?: Round | null;
    activeQuestion?: Question | null;
  }) => void;
  questionStarted: (question: Question) => void;
  questionEnded: (payload?: { activeQuestion?: Question | null }) => void;
  timerSync: (remainingSeconds: number) => void;
  quizStarted: () => void;
  quizEnded: (summary: QuizSummary) => void;
  handleStartQuiz: () => Promise<void>;
  handleEndQuiz: () => Promise<void>;
  handleStartRound: (roundId: string) => Promise<void>;
  handleEndRound: () => Promise<void>;
  handleStartQuestion: (questionId: string) => Promise<void>;
  handleEndQuestion: () => Promise<void>;
  handleSetActivePosition: (roundId: string, questionId?: string) => Promise<void>;
};

export type RuntimeSlice = RuntimeState & RuntimeActions;
