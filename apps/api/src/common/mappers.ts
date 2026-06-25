import type {
  Answer,
  Player,
  Question,
  QuestionOption,
  QuizSession,
  Round,
  RoundWithQuestions,
} from '@wedding-quiz/shared';
import { QuestionType, SessionStatus } from '@wedding-quiz/shared';
import type { Answer as AnswerEntity } from '../entities/answer.entity';
import type { Player as PlayerEntity } from '../entities/player.entity';
import type { Question as QuestionEntity } from '../entities/question.entity';
import type { QuestionOption as QuestionOptionEntity } from '../entities/question-option.entity';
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

export function toQuestionOptionDto(option: QuestionOptionEntity): QuestionOption {
  return {
    id: option.id,
    questionId: option.questionId,
    text: option.text,
    order: option.order,
  };
}

export function toQuestionDto(question: QuestionEntity): Question {
  const options = (question.options ?? [])
    .slice()
    .sort((a, b) => a.order - b.order)
    .map(toQuestionOptionDto);

  return {
    id: question.id,
    roundId: question.roundId,
    text: question.text,
    type: question.type as unknown as QuestionType,
    imageUrl: question.imageUrl ?? null,
    hideTextFromPlayers: question.hideTextFromPlayers ?? false,
    order: question.order,
    durationSeconds: question.durationSeconds,
    options,
    createdAt: question.createdAt.toISOString(),
  };
}

export function toPlayerQuestionDto(question: QuestionEntity): Question {
  return sanitizeQuestionForPlayer(toQuestionDto(question));
}

export function sanitizeQuestionForPlayer(question: Question): Question {
  if (question.hideTextFromPlayers) {
    return { ...question, text: '' };
  }
  return question;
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
    score: answer.score ?? null,
  };
}
