import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { join } from 'path';
import { loadEnv } from './load-env';
import {
  Admin,
  Answer,
  Player,
  Question,
  QuestionOption,
  QuizSession,
  Round,
} from '../entities';

loadEnv();

export default new DataSource({
  type: 'postgres',
  host: process.env.DATABASE_HOST || 'localhost',
  port: parseInt(process.env.DATABASE_PORT || '5432', 10),
  username: process.env.DATABASE_USER || 'postgres',
  password: process.env.DATABASE_PASSWORD || 'postgres',
  database: process.env.DATABASE_NAME || 'wedding_quiz',
  entities: [Admin, QuizSession, Player, Question, QuestionOption, Answer, Round],
  migrations: [join(__dirname, '../migrations/*.{ts,js}')],
  synchronize: false,
});
