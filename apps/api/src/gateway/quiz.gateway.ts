import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Logger, OnModuleInit, HttpException } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import {
  SocketEvents,
  SessionJoinPayload,
  SessionAdminJoinPayload,
  AnswerSubmitPayload,
  Question,
  Round,
} from '@wedding-quiz/shared';
import { QuizService, type EndQuestionResult } from '../modules/quiz/quiz.service';
import { toPlayerQuestionDto, sanitizeQuestionForPlayer } from '../common/mappers';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Player } from '../entities';
import { SessionsService } from '../modules/sessions/sessions.service';
import { AdminService } from '../modules/admin/admin.service';

@WebSocketGateway()
export class QuizGateway
  implements OnGatewayConnection, OnGatewayDisconnect, OnModuleInit
{
  @WebSocketServer()
  server!: Server;

  private readonly logger = new Logger(QuizGateway.name);
  private socketPlayers = new Map<string, string>();

  constructor(
    private readonly quizService: QuizService,
    private readonly sessionsService: SessionsService,
    private readonly adminService: AdminService,
    @InjectRepository(Player)
    private readonly playerRepo: Repository<Player>,
  ) {}

  onModuleInit() {
    this.quizService.bindTimerCallbacks({
      onQuestionEnd: async (slug, questionId) => {
        const result = await this.quizService.endQuestion(slug);
        this.emitAfterQuestionEnd(slug, result);
      },
      onTimerSync: (slug, endsAt, remainingSeconds) => {
        this.server.to(this.quizService.roomName(slug)).emit(SocketEvents.TIMER_SYNC, {
          endsAt: endsAt?.toISOString() ?? null,
          remainingSeconds,
        });
      },
      onQuestionStart: () => {
        // Emitted from REST controller via emitQuestionStart
      },
    });
  }

  handleConnection(client: Socket) {
    this.logger.log(`Client connected: ${client.id}`);
  }

  async handleDisconnect(client: Socket) {
    const playerId = this.socketPlayers.get(client.id);
    if (playerId) {
      const player = await this.playerRepo.findOne({ where: { id: playerId } });
      if (player) {
        player.socketId = null;
        await this.playerRepo.save(player);
        const session = await this.sessionsService.findById(player.sessionId);
        if (session) {
          this.server
            .to(this.quizService.roomName(session.slug))
            .emit(SocketEvents.PLAYER_LEFT, { playerId });
        }
      }
      this.socketPlayers.delete(client.id);
    }
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  @SubscribeMessage(SocketEvents.SESSION_ADMIN_JOIN)
  async handleAdminJoin(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: SessionAdminJoinPayload,
  ) {
    try {
      if (!payload.token || !this.adminService.verifyToken(payload.token)) {
        throw new HttpException('Invalid admin token', 401);
      }

      const room = this.quizService.roomName(payload.slug);
      await client.join(room);
      const players = await this.quizService.getPlayers(payload.slug);
      client.emit(SocketEvents.PLAYER_LIST, { players });
      return { ok: true };
    } catch (error) {
      this.emitError(client, error);
    }
  }

  @SubscribeMessage(SocketEvents.SESSION_JOIN)
  async handleSessionJoin(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: SessionJoinPayload,
  ) {
    try {
      const { player, state } = await this.quizService.joinPlayer(
        payload.slug,
        payload.username,
        payload.playerId,
        client.id,
      );

      const room = this.quizService.roomName(payload.slug);
      await client.join(room);
      this.socketPlayers.set(client.id, player.id);

      client.emit(SocketEvents.SESSION_STATE, state);

      const isRejoin = !!payload.playerId;
      if (!isRejoin) {
        this.server.to(room).emit(SocketEvents.PLAYER_JOINED, { player });
      }

      return { player };
    } catch (error) {
      this.emitError(client, error);
    }
  }

  @SubscribeMessage(SocketEvents.ANSWER_SUBMIT)
  async handleAnswerSubmit(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: AnswerSubmitPayload,
  ) {
    try {
      const result = await this.quizService.submitAnswer(
        payload.slug,
        payload.playerId,
        payload.questionId,
        payload.answerText,
      );

      const room = this.quizService.roomName(payload.slug);
      this.server.to(room).emit(SocketEvents.ANSWER_RECEIVED, result);

      return { ok: true };
    } catch (error) {
      this.emitError(client, error);
    }
  }

  emitQuizStarted(slug: string) {
    this.server.to(this.quizService.roomName(slug)).emit(SocketEvents.QUIZ_STARTED, { slug });
  }

  emitRoundStart(slug: string, round: Round) {
    this.server.to(this.quizService.roomName(slug)).emit(SocketEvents.ROUND_START, { round });
  }

  async emitQuizEnded(slug: string) {
    const summary = await this.quizService.getQuizSummary(slug);
    this.server
      .to(this.quizService.roomName(slug))
      .emit(SocketEvents.QUIZ_ENDED, {
        slug,
        summary: {
          ...summary,
          rounds: summary.rounds.map((round) => ({
            ...round,
            questions: round.questions.map(sanitizeQuestionForPlayer),
          })),
          questions: summary.questions.map(sanitizeQuestionForPlayer),
        },
      });
  }

  emitQuestionStart(
    slug: string,
    question: Question,
    endsAt: string,
    durationSeconds: number,
  ) {
    const playerQuestion = sanitizeQuestionForPlayer(question);
    this.server.to(this.quizService.roomName(slug)).emit(SocketEvents.QUESTION_START, {
      question: playerQuestion,
      endsAt,
      durationSeconds,
    });
    this.server.to(this.quizService.roomName(slug)).emit(SocketEvents.TIMER_SYNC, {
      endsAt,
      remainingSeconds: durationSeconds,
    });
  }

  emitAfterQuestionEnd(slug: string, result: EndQuestionResult) {
    const room = this.quizService.roomName(slug);
    this.server.to(room).emit(SocketEvents.QUESTION_END, {
      questionId: result.questionId,
      activeQuestion: result.activeQuestion
        ? sanitizeQuestionForPlayer(result.activeQuestion)
        : null,
    });

    if (result.nextQuestionStart) {
      this.emitQuestionStart(
        slug,
        result.nextQuestionStart.question,
        result.nextQuestionStart.endsAt,
        result.nextQuestionStart.durationSeconds,
      );
      return;
    }

    this.server.to(room).emit(SocketEvents.TIMER_SYNC, { endsAt: null, remainingSeconds: 0 });

    if (result.roundEnded) {
      this.server.to(room).emit(SocketEvents.ROUND_END, {
        roundId: result.roundEnded.roundId,
        activeRound: result.roundEnded.activeRound,
        activeQuestion: result.roundEnded.activeQuestion,
      });
    }
  }

  private emitError(client: Socket, error: unknown) {
    if (error instanceof HttpException) {
      const response = error.getResponse();
      const message =
        typeof response === 'string'
          ? response
          : (response as { message?: string | string[] }).message;
      client.emit(SocketEvents.ERROR, {
        code: String(error.getStatus()),
        message: Array.isArray(message) ? message.join(', ') : message ?? error.message,
      });
      return;
    }
    const message = error instanceof Error ? error.message : 'An unexpected error occurred';
    client.emit(SocketEvents.ERROR, { code: 'ERROR', message });
  }
}
