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
  toPlayerQuestionDto,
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

export type StartQuizResult = {
  session: ReturnType<typeof toSessionDto>;
  round: ReturnType<typeof toRoundDto> | null;
  question: ReturnType<typeof toQuestionDto> | null;
  endsAt: string | null;
  durationSeconds: number | null;
  autoAdvance: boolean;
};

export type StartRoundResult = {
  round: ReturnType<typeof toRoundDto>;
  question: ReturnType<typeof toQuestionDto>;
  endsAt: string;
  durationSeconds: number;
  autoAdvance: boolean;
};

type StartedQuestionInRound = {
  round: ReturnType<typeof toRoundDto>;
  question: ReturnType<typeof toQuestionDto>;
  endsAt: string;
  durationSeconds: number;
};

export type EndQuestionResult = {
  questionId: string;
  activeQuestion: ReturnType<typeof toQuestionDto> | null;
  nextQuestionStart?: {
    question: ReturnType<typeof toQuestionDto>;
    endsAt: string;
    durationSeconds: number;
  };
  roundEnded?: {
    roundId: string;
    activeRound: ReturnType<typeof toRoundDto> | null;
    activeQuestion: ReturnType<typeof toQuestionDto> | null;
  };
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
  private readonly autoAdvanceSessions = new Set<string>();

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
    let session = await this.getSessionOrThrow(slug);
    await this.ensureActivePointers(session);
    session = await this.getSessionOrThrow(slug);

    const rounds = await this.roundsService.findAllWithQuestions();
    const questions = await this.questionsService.findAll();
    const players = await this.playersService.findBySession(session.id);
    const currentQuestion = session.currentQuestionId
      ? await this.questionsService.findById(session.currentQuestionId)
      : null;
    const currentRound = session.currentRoundId
      ? await this.roundsService.findById(session.currentRoundId)
      : null;
    const activeRound = session.activeRoundId
      ? await this.roundsService.findById(session.activeRoundId)
      : null;
    const activeQuestion = session.activeQuestionId
      ? await this.questionsService.findById(session.activeQuestionId)
      : null;

    return {
      ...toSessionDto(session),
      currentRound: currentRound ? toRoundDto(currentRound) : null,
      currentQuestion: currentQuestion ? toQuestionDto(currentQuestion) : null,
      activeRound: activeRound ? toRoundDto(activeRound) : null,
      activeQuestion: activeQuestion ? toQuestionDto(activeQuestion) : null,
      roundsCount: rounds.length,
      questionsCount: questions.length,
      playersCount: players.length,
    };
  }

  async setActivePosition(slug: string, roundId: string, questionId?: string) {
    const session = await this.getSessionOrThrow(slug);
    if (session.status !== EntitySessionStatus.WAITING) {
      throw new BadRequestException('Active position can only be changed while quiz is waiting');
    }

    const round = await this.roundsService.findByIdOrThrow(roundId);
    const questions = await this.roundsService.findQuestionsByRound(roundId);
    if (questions.length === 0) {
      throw new BadRequestException('Round has no questions');
    }

    let targetQuestion = questions[0];
    if (questionId) {
      const found = questions.find((q) => q.id === questionId);
      if (!found) {
        throw new BadRequestException('Question does not belong to this round');
      }
      targetQuestion = found;
    }

    session.activeRoundId = round.id;
    session.activeQuestionId = targetQuestion.id;
    await this.sessionsService.save(session);

    return {
      activeRound: toRoundDto(round),
      activeQuestion: toQuestionDto(targetQuestion),
    };
  }

  async startQuiz(slug: string): Promise<StartQuizResult> {
    const session = await this.getSessionOrThrow(slug);
    if (session.status === EntitySessionStatus.ACTIVE) {
      throw new BadRequestException('Quiz is already active');
    }

    const roundsWithQuestions = await this.roundsService.countWithQuestions();
    if (roundsWithQuestions === 0) {
      throw new BadRequestException('Add at least one round with questions before starting');
    }

    await this.ensureActivePointers(session);
    const refreshed = await this.getSessionOrThrow(slug);
    if (!refreshed.activeRoundId || !refreshed.activeQuestionId) {
      throw new BadRequestException('No active round or question configured');
    }

    this.timerService.clearTimers(refreshed.id);
    refreshed.status = EntitySessionStatus.ACTIVE;
    refreshed.currentRoundId = null;
    refreshed.currentQuestionId = null;
    refreshed.questionStartedAt = null;
    refreshed.questionEndsAt = null;
    await this.sessionsService.save(refreshed);

    this.autoAdvanceSessions.add(refreshed.id);
    const started = await this.startRoundWithQuestion(
      slug,
      refreshed.activeRoundId,
      refreshed.activeQuestionId,
    );

    return {
      session: toSessionDto(await this.getSessionOrThrow(slug)),
      round: started.round,
      question: started.question,
      endsAt: started.endsAt,
      durationSeconds: started.durationSeconds,
      autoAdvance: true,
    };
  }

  async endQuiz(slug: string) {
    const session = await this.getSessionOrThrow(slug);
    this.autoAdvanceSessions.delete(session.id);
    this.timerService.clearTimers(session.id);
    session.status = EntitySessionStatus.WAITING;
    session.currentRoundId = null;
    session.currentQuestionId = null;
    session.questionStartedAt = null;
    session.questionEndsAt = null;
    await this.sessionsService.save(session);
    return toSessionDto(session);
  }

  async startRound(slug: string, roundId: string): Promise<StartRoundResult> {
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

    const questions = await this.roundsService.findQuestionsByRound(roundId);
    if (questions.length === 0) {
      throw new BadRequestException('Round has no questions');
    }

    this.autoAdvanceSessions.add(session.id);
    const started = await this.startRoundWithQuestion(slug, roundId, questions[0].id);
    return { ...started, autoAdvance: true };
  }

  async endRound(slug: string) {
    let session = await this.getSessionOrThrow(slug);
    if (!session.currentRoundId) {
      throw new BadRequestException('No active round');
    }

    this.autoAdvanceSessions.delete(session.id);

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

    const rounds = (await this.roundsService.findAllWithQuestions()).filter(
      (round) => round.questions.length > 0,
    );
    const currentIndex = rounds.findIndex((round) => round.id === roundId);
    const nextRound = currentIndex >= 0 ? rounds[currentIndex + 1] : undefined;
    if (nextRound) {
      session.activeRoundId = nextRound.id;
      session.activeQuestionId = nextRound.questions[0]?.id ?? null;
    }

    await this.sessionsService.save(session);

    return {
      roundId,
      activeRound: nextRound ? toRoundDto(await this.roundsService.findByIdOrThrow(nextRound.id)) : null,
      activeQuestion: nextRound?.questions[0] ?? null,
    };
  }

  async startQuestion(slug: string, questionId: string) {
    const session = await this.getSessionOrThrow(slug);
    if (session.status !== EntitySessionStatus.ACTIVE) {
      throw new BadRequestException('Quiz must be active to start a question');
    }
    if (session.currentQuestionId) {
      throw new BadRequestException('Another question is already active');
    }

    const question = await this.questionsService.findById(questionId);
    if (!question) {
      throw new NotFoundException('Question not found');
    }

    this.autoAdvanceSessions.delete(session.id);

    const needsRound =
      !session.currentRoundId || session.currentRoundId !== question.roundId;

    if (needsRound) {
      const started = await this.startRoundWithQuestion(slug, question.roundId, questionId);
      return { ...started, roundStarted: true as const };
    }

    const started = await this.startQuestionInternal(slug, questionId);
    const round = await this.roundsService.findByIdOrThrow(session.currentRoundId!);
    return {
      round: toRoundDto(round),
      ...started,
      roundStarted: false as const,
    };
  }

  async endQuestion(slug: string): Promise<EndQuestionResult> {
    const session = await this.getSessionOrThrow(slug);
    if (!session.currentQuestionId) {
      throw new BadRequestException('No active question');
    }

    const questionId = session.currentQuestionId;
    const roundId = session.currentRoundId;
    this.timerService.clearTimers(session.id);
    session.currentQuestionId = null;
    session.questionStartedAt = null;
    session.questionEndsAt = null;

    if (roundId) {
      const questions = await this.roundsService.findQuestionsByRound(roundId);
      const currentIndex = questions.findIndex((q) => q.id === questionId);
      const nextQuestion = currentIndex >= 0 ? questions[currentIndex + 1] : undefined;
      if (nextQuestion) {
        session.activeQuestionId = nextQuestion.id;
      }
    }

    await this.sessionsService.save(session);

    let activeQuestion = null;
    if (session.activeQuestionId) {
      const q = await this.questionsService.findById(session.activeQuestionId);
      activeQuestion = q ? toQuestionDto(q) : null;
    }

    const base: EndQuestionResult = { questionId, activeQuestion };

    if (!roundId || !this.autoAdvanceSessions.has(session.id)) {
      return base;
    }

    const questions = await this.roundsService.findQuestionsByRound(roundId);
    const currentIndex = questions.findIndex((q) => q.id === questionId);
    const nextQuestion = currentIndex >= 0 ? questions[currentIndex + 1] : undefined;

    if (nextQuestion) {
      const started = await this.startQuestionInternal(slug, nextQuestion.id);
      return {
        ...base,
        activeQuestion: started.question,
        nextQuestionStart: started,
      };
    }

    this.autoAdvanceSessions.delete(session.id);
    const roundEnded = await this.endRound(slug);
    return {
      questionId,
      activeQuestion: roundEnded.activeQuestion,
      roundEnded,
    };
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

  async getRoundSummary(slug: string, roundId: string) {
    const session = await this.getSessionOrThrow(slug);
    const round = await this.roundsService.findByIdOrThrow(roundId);
    const questions = await this.roundsService.findQuestionsByRound(roundId);
    const questionById = new Map(questions.map((q) => [q.id, q]));
    const answers = await this.answersService.findBySessionAndQuestions(
      session.id,
      questions.map((q) => q.id),
    );

    return {
      round: toRoundDto(round),
      rows: answers.map((answer) => ({
        answer: toAnswerDto(answer),
        player: toPlayerDto(answer.player),
        questionText: questionById.get(answer.questionId)?.text ?? '',
      })),
    };
  }

  async setAnswerScore(slug: string, answerId: string, score: number | null) {
    const session = await this.getSessionOrThrow(slug);
    const answer = await this.answersService.updateScore(answerId, session.id, score);
    return toAnswerDto(answer);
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
      currentQuestion = q ? toPlayerQuestionDto(q) : null;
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
      questions: questions.map(toPlayerQuestionDto),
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

  private async startRoundWithQuestion(
    slug: string,
    roundId: string,
    questionId: string,
  ): Promise<StartedQuestionInRound> {
    const round = await this.roundsService.findByIdOrThrow(roundId);
    const questions = await this.roundsService.findQuestionsByRound(roundId);
    const question = questions.find((q) => q.id === questionId);
    if (!question) {
      throw new BadRequestException('Question does not belong to this round');
    }

    const session = await this.getSessionOrThrow(slug);
    session.currentRoundId = round.id;
    session.activeRoundId = round.id;
    session.activeQuestionId = question.id;
    await this.sessionsService.save(session);

    const questionResult = await this.startQuestionInternal(slug, question.id);
    return {
      round: toRoundDto(round),
      question: questionResult.question,
      endsAt: questionResult.endsAt,
      durationSeconds: questionResult.durationSeconds,
    };
  }

  private async startQuestionInternal(slug: string, questionId: string) {
    const session = await this.getSessionOrThrow(slug);
    const question = await this.questionsService.findById(questionId);
    if (!question) {
      throw new NotFoundException('Question not found');
    }
    if (!session.currentRoundId) {
      throw new BadRequestException('Start a round before starting a question');
    }
    if (question.roundId !== session.currentRoundId) {
      throw new BadRequestException('Question does not belong to the active round');
    }
    if (session.currentQuestionId) {
      throw new BadRequestException('Another question is already active');
    }

    const startedAt = new Date();
    const endsAt = new Date(startedAt.getTime() + question.durationSeconds * 1000);

    session.currentQuestionId = question.id;
    session.activeQuestionId = question.id;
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

  private async ensureActivePointers(session: QuizSession): Promise<void> {
    const rounds = (await this.roundsService.findAllWithQuestions()).filter(
      (round) => round.questions.length > 0,
    );
    if (rounds.length === 0) return;

    let changed = false;
    const firstRound = rounds[0];

    if (!session.activeRoundId || !rounds.some((round) => round.id === session.activeRoundId)) {
      session.activeRoundId = firstRound.id;
      changed = true;
    }

    const activeRound = rounds.find((round) => round.id === session.activeRoundId)!;
    const firstQuestion = activeRound.questions[0];

    if (
      !session.activeQuestionId ||
      !activeRound.questions.some((question) => question.id === session.activeQuestionId)
    ) {
      session.activeQuestionId = firstQuestion?.id ?? null;
      changed = true;
    }

    if (changed) {
      await this.sessionsService.save(session);
    }
  }

  private async getSessionOrThrow(slug: string) {
    const session = await this.sessionsService.findBySlug(slug);
    if (!session) {
      throw new NotFoundException('Session not found');
    }
    return session;
  }
}
