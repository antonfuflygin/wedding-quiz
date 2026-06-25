import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { SocketEvents } from '@wedding-quiz/shared';
import { QuizService } from '../quiz/quiz.service';
import { QuizGateway } from '../../gateway/quiz.gateway';
import { AdminAuthGuard } from '../admin/admin-auth.guard';
import { SetActivePositionDto } from './dto/set-active-position.dto';
import { UpdateAnswerScoreDto } from '../answers/dto/update-answer-score.dto';
import { sanitizeQuestionForPlayer } from '../../common/mappers';

@Controller('api/sessions')
@UseGuards(AdminAuthGuard)
export class SessionsController {
  constructor(
    private readonly quizService: QuizService,
    private readonly gateway: QuizGateway,
  ) {}

  @Post()
  create() {
    return this.quizService.createSession();
  }

  @Get(':slug')
  get(@Param('slug') slug: string) {
    return this.quizService.getSession(slug);
  }

  @Patch(':slug/active')
  setActive(@Param('slug') slug: string, @Body() dto: SetActivePositionDto) {
    return this.quizService.setActivePosition(slug, dto.roundId, dto.questionId);
  }

  @Post(':slug/start')
  async start(@Param('slug') slug: string) {
    const result = await this.quizService.startQuiz(slug);
    this.gateway.emitQuizStarted(slug);
    if (result.round) {
      this.gateway.emitRoundStart(slug, result.round);
    }
    if (result.question && result.endsAt && result.durationSeconds != null) {
      this.gateway.emitQuestionStart(
        slug,
        result.question,
        result.endsAt,
        result.durationSeconds,
      );
    }
    return {
      ...result.session,
      round: result.round,
      question: result.question,
      endsAt: result.endsAt,
      durationSeconds: result.durationSeconds,
      autoAdvance: result.autoAdvance,
    };
  }

  @Post(':slug/end')
  async end(@Param('slug') slug: string) {
    const session = await this.quizService.endQuiz(slug);
    await this.gateway.emitQuizEnded(slug);
    return session;
  }

  @Post(':slug/rounds/:roundId/start')
  async startRound(
    @Param('slug') slug: string,
    @Param('roundId') roundId: string,
  ) {
    const result = await this.quizService.startRound(slug, roundId);
    this.gateway.emitRoundStart(slug, result.round);
    this.gateway.emitQuestionStart(
      slug,
      result.question,
      result.endsAt,
      result.durationSeconds,
    );
    return result;
  }

  @Post(':slug/rounds/end')
  async endRound(@Param('slug') slug: string) {
    const result = await this.quizService.endRound(slug);
    this.gateway.server
      .to(this.quizService.roomName(slug))
      .emit(SocketEvents.ROUND_END, {
        roundId: result.roundId,
        activeRound: result.activeRound,
        activeQuestion: result.activeQuestion
          ? sanitizeQuestionForPlayer(result.activeQuestion)
          : null,
      });
    return result;
  }

  @Post(':slug/questions/:questionId/start')
  async startQuestion(
    @Param('slug') slug: string,
    @Param('questionId') questionId: string,
  ) {
    const result = await this.quizService.startQuestion(slug, questionId);
    if (result.roundStarted) {
      this.gateway.emitRoundStart(slug, result.round);
    }
    this.gateway.emitQuestionStart(
      slug,
      result.question,
      result.endsAt,
      result.durationSeconds,
    );
    return result;
  }

  @Post(':slug/questions/end')
  async endQuestion(@Param('slug') slug: string) {
    const result = await this.quizService.endQuestion(slug);
    this.gateway.emitAfterQuestionEnd(slug, result);
    return result;
  }

  @Get(':slug/players')
  getPlayers(@Param('slug') slug: string) {
    return this.quizService.getPlayers(slug);
  }

  @Get(':slug/answers')
  getAnswers(
    @Param('slug') slug: string,
    @Query('questionId') questionId?: string,
  ) {
    return this.quizService.getAnswers(slug, questionId);
  }

  @Get(':slug/summary')
  getSummary(@Param('slug') slug: string) {
    return this.quizService.getQuizSummary(slug);
  }

  @Get(':slug/rounds/:roundId/summary')
  getRoundSummary(
    @Param('slug') slug: string,
    @Param('roundId') roundId: string,
  ) {
    return this.quizService.getRoundSummary(slug, roundId);
  }

  @Patch(':slug/answers/:answerId/score')
  setAnswerScore(
    @Param('slug') slug: string,
    @Param('answerId') answerId: string,
    @Body() dto: UpdateAnswerScoreDto,
  ) {
    return this.quizService.setAnswerScore(slug, answerId, dto.score ?? null);
  }

  @Post(':slug/cleanup')
  cleanup(@Param('slug') slug: string) {
    return this.quizService.cleanupPastSessions(slug);
  }
}
