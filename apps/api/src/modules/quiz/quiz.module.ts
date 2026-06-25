import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  Admin,
  Answer,
  Player,
  Question,
  QuestionOption,
  QuizSession,
  Round,
} from '../../entities';
import { AdminModule } from '../admin/admin.module';
import { SessionsService } from '../sessions/sessions.service';
import { QuestionsService } from '../questions/questions.service';
import { QuestionsController } from '../questions/questions.controller';
import { RoundsService } from '../rounds/rounds.service';
import { RoundsController } from '../rounds/rounds.controller';
import { PlayersService } from '../players/players.service';
import { AnswersService } from '../answers/answers.service';
import { QuizService, TimerService } from './quiz.service';
import { SessionsController } from '../sessions/sessions.controller';
import { QuizGateway } from '../../gateway/quiz.gateway';

@Module({
  imports: [
    TypeOrmModule.forFeature([Admin, QuizSession, Player, Question, QuestionOption, Answer, Round]),
    AdminModule,
  ],
  controllers: [SessionsController, QuestionsController, RoundsController],
  providers: [
    SessionsService,
    QuestionsService,
    RoundsService,
    PlayersService,
    AnswersService,
    QuizService,
    TimerService,
    QuizGateway,
  ],
  exports: [QuizService, QuizGateway],
})
export class QuizModule {}
