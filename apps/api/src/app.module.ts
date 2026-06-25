import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { loadEnv } from './config/load-env';
import {
  Admin,
  Answer,
  Player,
  Question,
  QuestionOption,
  QuizSession,
  Round,
} from './entities';
import { QuizModule } from './modules/quiz/quiz.module';
import { AdminModule } from './modules/admin/admin.module';
import { UploadsModule } from './modules/uploads/uploads.module';

loadEnv();

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      ignoreEnvFile: true,
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres' as const,
        host: config.get<string>('DATABASE_HOST', 'localhost'),
        port: config.get<number>('DATABASE_PORT', 5432),
        username: config.get<string>('DATABASE_USER', 'postgres'),
        password: config.get<string>('DATABASE_PASSWORD', 'postgres'),
        database: config.get<string>('DATABASE_NAME', 'wedding_quiz'),
        entities: [Admin, QuizSession, Player, Question, QuestionOption, Answer, Round],
        synchronize: false,
      }),
    }),
    AdminModule,
    QuizModule,
    UploadsModule,
  ],
})
export class AppModule {}
