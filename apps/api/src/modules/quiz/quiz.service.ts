import {
  BadRequestException,
  Injectable,
  NotFoundException,
  OnModuleDestroy,
} from '@nestjs/common';
import { SessionStatus } from '@wedding-quiz/shared';
import { EntitySessionStatus, QuizSession } from '../../entities';
import { SessionsService } from '../sessions/sessions.service';
import { QuestionsService } from '../questions/questions.service';
import { RoundsService } from '../rounds/rounds.service';
import { PlayersService } from '../players/players.service';
import { AnswersService } from '../answers/answers.service';
import {
  toAnswerDto,
  toPlayerDto,
  toQuestionDto,
  toRoundDto,
  toSessionDto,
} from '../../common/mappers';

export type TimerCallbacks = {
  onQuestionEnd: (slug: string, questionId: string) => void;
  onTimerSync: (slug: string, endsAt: Date | null, remainingSeconds: number) => void;
  onQuestionStart: (
    slug: string,
    question: ReturnType<typeof toQuestionDto>,
    endsAt: Date,
    durationSeconds: number,
  ) => void;
};

@Injectable()
export class TimerService implements OnModuleDestroy {
  private timers = new Map<string, NodeJS.Timeout>();
  private syncIntervals = new Map<string, NodeJS.Timeout>();
  private callbacks: TimerCallbacks | null = null;

  setCallbacks(callbacks: TimerCallbacks) {
    this.callbacks = callbacks;
  }

  getRemainingSeconds(endsAt: Date | null): number {
    if (!endsAt) return 0;
    return Math.max(0, Math.ceil((endsAt.getTime() - Date.now()) / 1000));
  }

  startQuestionTimer(sessionId: string, slug: string, endsAt: Date, questionId: string) {
    this.clearTimers(sessionId);

    const remainingMs = endsAt.getTime() - Date.now();
    const timeout = setTimeout(() => {
      this.callbacks?.onQuestionEnd(slug, questionId);
      this.clearTimers(sessionId);
    }, Math.max(0, remainingMs));

    const syncInterval = setInterval(() => {
      const remaining = this.getRemainingSeconds(endsAt);
      this.callbacks?.onTimerSync(slug, endsAt, remaining);
      if (remaining <= 0) {
        this.clearSyncInterval(sessionId);
      }
    }, 1000);

    this.timers.set(sessionId, timeout);
    this.syncIntervals.set(sessionId, syncInterval);
    this.callbacks?.onTimerSync(slug, endsAt, this.getRemainingSeconds(endsAt));
  }

  clearTimers(sessionId: string) {
    const timer = this.timers.get(sessionId);
    if (timer) {
      clearTimeout(timer);
      this.timers.delete(sessionId);
    }
    this.clearSyncInterval(sessionId);
  }

  private clearSyncInterval(sessionId: string) {
    const interval = this.syncIntervals.get(sessionId);
    if (interval) {
      clearInterval(interval);
      this.syncIntervals.delete(sessionId);
    }
  }

  onModuleDestroy() {
    for (const sessionId of [...this.timers.keys()]) {
      this.clearTimers(sessionId);
    }
  }
}

@Injectable()
export class QuizService {
  constructor(
    private readonly sessionsService: SessionsService,
    private readonly questionsService: QuestionsService,
    private readonly roundsService: RoundsService,
    private readonly playersService: PlayersService,
    private readonly answersService: AnswersService,
    private readonly timerService: TimerService,
  ) {}

  bindTimerCallbacks(callbacks: TimerCallbacks) {
    this.timerService.setCallbacks(callbacks);
  }

  async createSession() {
    const session = await this.sessionsService.create();
    return { id: session.id, slug: session.slug };
  }

  async getSession(slug: string) {
    const session = await this.getSessionOrThrow(slug);
    const rounds = await this.roundsService.findAllWithQuestions();
    const questions = await this.questionsService.findAll();
    const players = await this.playersService.findBySession(session.id);
    const currentQuestion = session.currentQuestionId
      ? await this.questionsService.findById(session.currentQuestionId)
      : null;
    const currentRound = session.currentRoundId
      ? await this.roundsService.findById(session.currentRoundId)
      : null;

    return {
      ...toSessionDto(session),
      currentRound: currentRound ? toRoundDto(currentRound) : null,
      currentQuestion: currentQuestion ? toQuestionDto(currentQuestion) : null,
      roundsCount: rounds.length,
      questionsCount: questions.length,
      playersCount: players.length,
    };
  }

  async startQuiz(slug: string) {
    const session = await this.getSessionOrThrow(slug);
    if (session.status === EntitySessionStatus.ACTIVE) {
      throw new BadRequestException('Quiz is already active');
    }

    const roundsWithQuestions = await this.roundsService.countWithQuestions();
    if (roundsWithQuestions === 0) {
      throw new BadRequestException('Add at least one round with questions before starting');
    }

    this.timerService.clearTimers(session.id);
    session.status = EntitySessionStatus.ACTIVE;
    session.currentRoundId = null;
    session.currentQuestionId = null;
    session.questionStartedAt = null;
    session.questionEndsAt = null;
    await this.sessionsService.save(session);
    return toSessionDto(session);
  }

  async endQuiz(slug: string) {
    const session = await this.getSessionOrThrow(slug);
    this.timerService.clearTimers(session.id);
    session.status = EntitySessionStatus.WAITING;
    session.currentRoundId = null;
    session.currentQuestionId = null;
    session.questionStartedAt = null;
    session.questionEndsAt = null;
    await this.sessionsService.save(session);
    return toSessionDto(session);
  }

  async startRound(slug: string, roundId: string) {
    const session = await this.getSessionOrThrow(slug);
    if (session.status !== EntitySessionStatus.ACTIVE) {
      throw new BadRequestException('Quiz must be active to start a round');
    }
    if (session.currentRoundId) {
      throw new BadRequestException('Another round is already active');
    }
    if (session.currentQuestionId) {
      throw new BadRequestException('Finish the current question before starting a round');
    }

    const round = await this.roundsService.findByIdOrThrow(roundId);
    const questions = await this.roundsService.findQuestionsByRound(roundId);
    if (questions.length === 0) {
      throw new BadRequestException('Round has no questions');
    }

    session.currentRoundId = round.id;
    await this.sessionsService.save(session);

    return { round: toRoundDto(round) };
  }

  async endRound(slug: string) {
    let session = await this.getSessionOrThrow(slug);
    if (!session.currentRoundId) {
      throw new BadRequestException('No active round');
    }

    if (session.currentQuestionId) {
      await this.endQuestion(slug);
      session = await this.getSessionOrThrow(slug);
    }

    const roundId = session.currentRoundId!;
    this.timerService.clearTimers(session.id);
    session.currentRoundId = null;
    session.currentQuestionId = null;
    session.questionStartedAt = null;
    session.questionEndsAt = null;
    await this.sessionsService.save(session);

    return { roundId };
  }

  async startQuestion(slug: string, questionId: string) {
    const session = await this.getSessionOrThrow(slug);
    if (session.status !== EntitySessionStatus.ACTIVE) {
      throw new BadRequestException('Quiz must be active to start a question');
    }
    if (!session.currentRoundId) {
      throw new BadRequestException('Start a round before starting a question');
    }
    if (session.currentQuestionId) {
      throw new BadRequestException('Another question is already active');
    }

    const question = await this.questionsService.findById(questionId);
    if (!question) {
      throw new NotFoundException('Question not found');
    }
    if (question.roundId !== session.currentRoundId) {
      throw new BadRequestException('Question does not belong to the active round');
    }

    const startedAt = new Date();
    const endsAt = new Date(startedAt.getTime() + question.durationSeconds * 1000);

    session.currentQuestionId = question.id;
    session.questionStartedAt = startedAt;
    session.questionEndsAt = endsAt;
    await this.sessionsService.save(session);

    this.timerService.startQuestionTimer(session.id, slug, endsAt, question.id);

    return {
      question: toQuestionDto(question),
      endsAt: endsAt.toISOString(),
      durationSeconds: question.durationSeconds,
    };
  }

  async endQuestion(slug: string) {
    const session = await this.getSessionOrThrow(slug);
    if (!session.currentQuestionId) {
      throw new BadRequestException('No active question');
    }

    const questionId = session.currentQuestionId;
    this.timerService.clearTimers(session.id);
    session.currentQuestionId = null;
    session.questionStartedAt = null;
    session.questionEndsAt = null;
    await this.sessionsService.save(session);

    return { questionId };
  }

  async getPlayers(slug: string) {
    const session = await this.getSessionOrThrow(slug);
    const players = await this.playersService.findBySession(session.id);
    return players.map(toPlayerDto);
  }

  async getAnswers(slug: string, questionId?: string) {
    const session = await this.getSessionOrThrow(slug);
    const answers = await this.answersService.findBySession(session.id, questionId);
    return answers.map(toAnswerDto);
  }

  async joinPlayer(slug: string, username: string, playerId?: string, socketId?: string) {
    const session = await this.getSessionOrThrow(slug);

    let player;
    if (playerId) {
      const existing = await this.playersService.findById(playerId);
      if (!existing || existing.sessionId !== session.id) {
        throw new NotFoundException('Player not found');
      }
      existing.socketId = socketId ?? null;
      player = await this.playersService.save(existing);
    } else {
      const trimmed = username.trim();
      if (!trimmed) {
        throw new BadRequestException('Username is required');
      }
      player = await this.playersService.create(session.id, trimmed, socketId ?? '');
    }

    const state = await this.buildPlayerState(session, player.id);
    return { player: toPlayerDto(player), state };
  }

  async submitAnswer(
    slug: string,
    playerId: string,
    questionId: string,
    answerText: string,
  ) {
    const session = await this.getSessionOrThrow(slug);
    if (session.status !== EntitySessionStatus.ACTIVE) {
      throw new BadRequestException('Quiz is not active');
    }
    if (!session.currentRoundId) {
      throw new BadRequestException('No active round');
    }
    if (!session.currentQuestionId || session.currentQuestionId !== questionId) {
      throw new BadRequestException('This question is not active');
    }

    const player = await this.playersService.findById(playerId);
    if (!player || player.sessionId !== session.id) {
      throw new NotFoundException('Player not found');
    }

    const existing = await this.answersService.findByPlayerAndQuestion(
      playerId,
      questionId,
    );
    if (existing) {
      throw new BadRequestException('Answer already submitted');
    }

    const trimmed = answerText.trim();
    if (!trimmed) {
      throw new BadRequestException('Answer cannot be empty');
    }

    const now = Date.now();
    const endsAt = session.questionEndsAt?.getTime() ?? 0;
    if (now > endsAt) {
      throw new BadRequestException('Time is up for this question');
    }

    const answer = await this.answersService.create({
      sessionId: session.id,
      questionId,
      playerId,
      answerText: trimmed,
      isLate: false,
    });

    return { answer: toAnswerDto(answer), player: toPlayerDto(player) };
  }

  async buildPlayerState(session: QuizSession, playerId: string) {
    let currentRound = null;
    if (session.currentRoundId) {
      const round = await this.roundsService.findById(session.currentRoundId);
      currentRound = round ? toRoundDto(round) : null;
    }

    let currentQuestion = null;
    if (session.currentQuestionId) {
      const q = await this.questionsService.findById(session.currentQuestionId);
      currentQuestion = q ? toQuestionDto(q) : null;
    }

    let hasAnswered = false;
    let answerText: string | undefined;
    if (session.currentQuestionId) {
      const answer = await this.answersService.findByPlayerAndQuestion(
        playerId,
        session.currentQuestionId,
      );
      if (answer) {
        hasAnswered = true;
        answerText = answer.answerText;
      }
    }

    return {
      status: session.status as unknown as SessionStatus,
      currentRound,
      currentQuestion,
      endsAt: session.questionEndsAt?.toISOString() ?? null,
      playerState: { hasAnswered, answerText },
    };
  }

  async getQuizSummary(slug: string) {
    const session = await this.getSessionOrThrow(slug);
    const players = await this.playersService.findBySession(session.id);
    const rounds = await this.roundsService.findAllWithQuestions();
    const questions = await this.questionsService.findAll();
    const answers = await this.answersService.findBySession(session.id);
    return {
      players: players.map(toPlayerDto),
      rounds,
      questions: questions.map(toQuestionDto),
      answers: answers.map(toAnswerDto),
    };
  }

  async cleanupPastSessions(slug: string) {
    await this.getSessionOrThrow(slug);

    const pastSessions = await this.sessionsService.findAllExceptSlug(slug);
    for (const session of pastSessions) {
      this.timerService.clearTimers(session.id);
    }

    const deletedSessions = await this.sessionsService.deleteExceptSlug(slug);

    return { deletedSessions };
  }

  roomName(slug: string) {
    return `session:${slug}`;
  }

  private async getSessionOrThrow(slug: string) {
    const session = await this.sessionsService.findBySlug(slug);
    if (!session) {
      throw new NotFoundException('Session not found');
    }
    return session;
  }
}
