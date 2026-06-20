import type {
  Answer,
  Player,
  Question,
  QuizSession,
  Round,
  RoundWithQuestions,
  SessionStatus,
} from './types';

/** Socket.IO event names — single source of truth */
export const SocketEvents = {
  // Client → Server
  SESSION_JOIN: 'session:join',
  SESSION_ADMIN_JOIN: 'session:admin-join',
  ANSWER_SUBMIT: 'answer:submit',

  // Server → Client
  SESSION_STATE: 'session:state',
  PLAYER_JOINED: 'player:joined',
  PLAYER_LEFT: 'player:left',
  PLAYER_LIST: 'player:list',
  QUESTION_START: 'question:start',
  QUESTION_END: 'question:end',
  ANSWER_RECEIVED: 'answer:received',
  QUIZ_STARTED: 'quiz:started',
  QUIZ_ENDED: 'quiz:ended',
  ROUND_START: 'round:start',
  ROUND_END: 'round:end',
  TIMER_SYNC: 'timer:sync',
  ERROR: 'error',
} as const;

// --- Client → Server payloads ---

export interface SessionJoinPayload {
  slug: string;
  username: string;
  playerId?: string;
}

export interface SessionAdminJoinPayload {
  slug: string;
  token: string;
}

export interface AnswerSubmitPayload {
  slug: string;
  playerId: string;
  questionId: string;
  answerText: string;
}

// --- Server → Client payloads ---

export interface SessionStatePayload {
  status: SessionStatus;
  currentRound: Round | null;
  currentQuestion: Question | null;
  endsAt: string | null;
  playerState: {
    hasAnswered: boolean;
    answerText?: string;
  };
}

export interface PlayerJoinedPayload {
  player: Player;
}

export interface PlayerLeftPayload {
  playerId: string;
}

export interface PlayerListPayload {
  players: Player[];
}

export interface QuestionStartPayload {
  question: Question;
  endsAt: string;
  durationSeconds: number;
}

export interface QuestionEndPayload {
  questionId: string;
  activeQuestion?: Question | null;
}

export interface AnswerReceivedPayload {
  answer: Answer;
  player: Player;
}

export interface QuizStartedPayload {
  slug: string;
}

export interface RoundStartPayload {
  round: Round;
}

export interface RoundEndPayload {
  roundId: string;
  activeRound?: Round | null;
  activeQuestion?: Question | null;
}

export interface QuizEndedPayload {
  slug: string;
  summary: {
    players: Player[];
    rounds: RoundWithQuestions[];
    questions: Question[];
    answers: Answer[];
  };
}

export interface TimerSyncPayload {
  endsAt: string | null;
  remainingSeconds: number;
}

export interface SocketErrorPayload {
  code: string;
  message: string;
}

export interface CreateSessionResponse {
  id: string;
  slug: string;
}

export interface SessionDetailResponse extends QuizSession {
  currentRound: Round | null;
  currentQuestion: Question | null;
  activeRound: Round | null;
  activeQuestion: Question | null;
  roundsCount: number;
  questionsCount: number;
  playersCount: number;
}
