export enum SessionStatus {
  WAITING = 'WAITING',
  ACTIVE = 'ACTIVE',
  FINISHED = 'FINISHED',
}

export enum QuestionType {
  TEXT = 'TEXT',
  CHOICE = 'CHOICE',
}

export interface Admin {
  id: string;
  username: string;
  createdAt: string;
}

export interface QuizSession {
  id: string;
  slug: string;
  status: SessionStatus;
  currentRoundId: string | null;
  currentQuestionId: string | null;
  activeRoundId: string | null;
  activeQuestionId: string | null;
  questionStartedAt: string | null;
  questionEndsAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Player {
  id: string;
  sessionId: string;
  username: string;
  socketId: string | null;
  joinedAt: string;
}

export interface Round {
  id: string;
  title: string;
  order: number;
  createdAt: string;
}

export interface QuestionOption {
  id: string;
  questionId: string;
  text: string;
  order: number;
}

export interface Question {
  id: string;
  roundId: string;
  text: string;
  type: QuestionType;
  imageUrl: string | null;
  hideTextFromPlayers: boolean;
  order: number;
  durationSeconds: number;
  options: QuestionOption[];
  createdAt: string;
}

export interface RoundWithQuestions extends Round {
  questions: Question[];
}

export interface Answer {
  id: string;
  sessionId: string;
  questionId: string;
  playerId: string;
  answerText: string;
  submittedAt: string;
  isLate: boolean;
  score: number | null;
}

export interface RoundSummaryRow {
  answer: Answer;
  player: Player;
  questionText: string;
}

export interface RoundSummary {
  round: Round;
  rows: RoundSummaryRow[];
}

export interface SessionSummary {
  session: QuizSession;
  players: Player[];
  rounds: RoundWithQuestions[];
  questions: Question[];
  answers: Answer[];
}

export type PlayerScreenState =
  | 'username'
  | 'waiting'
  | 'active'
  | 'submitted'
  | 'time_up'
  | 'finished';
