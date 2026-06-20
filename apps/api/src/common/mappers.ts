import type {
  Answer,
  Player,
  Question,
  QuizSession,
  Round,
  RoundWithQuestions,
} from '@wedding-quiz/shared';
import { SessionStatus } from '@wedding-quiz/shared';
import type { Answer as AnswerEntity } from '../entities/answer.entity';
import type { Player as PlayerEntity } from '../entities/player.entity';
import type { Question as QuestionEntity } from '../entities/question.entity';
import type { QuizSession as QuizSessionEntity } from '../entities/quiz-session.entity';
import type { Round as RoundEntity } from '../entities/round.entity';

export function toSessionDto(session: QuizSessionEntity): QuizSession {
  return {
    id: session.id,
    slug: session.slug,
    status: session.status as unknown as SessionStatus,
    currentRoundId: session.currentRoundId,
    currentQuestionId: session.currentQuestionId,
    activeRoundId: session.activeRoundId,
    activeQuestionId: session.activeQuestionId,
    questionStartedAt: session.questionStartedAt?.toISOString() ?? null,
    questionEndsAt: session.questionEndsAt?.toISOString() ?? null,
    createdAt: session.createdAt.toISOString(),
    updatedAt: session.updatedAt.toISOString(),
  };
}

export function toRoundDto(round: RoundEntity): Round {
  return {
    id: round.id,
    title: round.title,
    order: round.order,
    createdAt: round.createdAt.toISOString(),
  };
}

export function toRoundWithQuestionsDto(
  round: RoundEntity,
  questions: QuestionEntity[],
): RoundWithQuestions {
  return {
    ...toRoundDto(round),
    questions: questions
      .filter((q) => q.roundId === round.id)
      .sort((a, b) => a.order - b.order)
      .map(toQuestionDto),
  };
}

export function toQuestionDto(question: QuestionEntity): Question {
  return {
    id: question.id,
    roundId: question.roundId,
    text: question.text,
    order: question.order,
    durationSeconds: question.durationSeconds,
    createdAt: question.createdAt.toISOString(),
  };
}

export function toPlayerDto(player: PlayerEntity): Player {
  return {
    id: player.id,
    sessionId: player.sessionId,
    username: player.username,
    socketId: player.socketId,
    joinedAt: player.joinedAt.toISOString(),
  };
}

export function toAnswerDto(answer: AnswerEntity): Answer {
  return {
    id: answer.id,
    sessionId: answer.sessionId,
    questionId: answer.questionId,
    playerId: answer.playerId,
    answerText: answer.answerText,
    submittedAt: answer.submittedAt.toISOString(),
    isLate: answer.isLate,
  };
}
