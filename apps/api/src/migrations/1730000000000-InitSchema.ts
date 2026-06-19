import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitSchema1730000000000 implements MigrationInterface {
  name = 'InitSchema1730000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);

    await queryRunner.query(`
      CREATE TYPE "quiz_sessions_status_enum" AS ENUM('WAITING', 'ACTIVE', 'FINISHED')
    `);

    await queryRunner.query(`
      CREATE TABLE "admins" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "username" character varying(100) NOT NULL,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_admins" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "quiz_sessions" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "slug" character varying(12) NOT NULL,
        "status" "quiz_sessions_status_enum" NOT NULL DEFAULT 'WAITING',
        "current_question_id" uuid,
        "question_started_at" TIMESTAMP WITH TIME ZONE,
        "question_ends_at" TIMESTAMP WITH TIME ZONE,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_quiz_sessions_slug" UNIQUE ("slug"),
        CONSTRAINT "PK_quiz_sessions" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "questions" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "session_id" uuid NOT NULL,
        "text" text NOT NULL,
        "order" integer NOT NULL,
        "duration_seconds" integer NOT NULL DEFAULT 30,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_questions" PRIMARY KEY ("id"),
        CONSTRAINT "FK_questions_session" FOREIGN KEY ("session_id")
          REFERENCES "quiz_sessions"("id") ON DELETE CASCADE
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "players" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "session_id" uuid NOT NULL,
        "username" character varying(50) NOT NULL,
        "socket_id" character varying(100),
        "joined_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_players" PRIMARY KEY ("id"),
        CONSTRAINT "FK_players_session" FOREIGN KEY ("session_id")
          REFERENCES "quiz_sessions"("id") ON DELETE CASCADE
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "answers" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "session_id" uuid NOT NULL,
        "question_id" uuid NOT NULL,
        "player_id" uuid NOT NULL,
        "answer_text" text NOT NULL,
        "submitted_at" TIMESTAMP NOT NULL DEFAULT now(),
        "is_late" boolean NOT NULL DEFAULT false,
        CONSTRAINT "PK_answers" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_answers_player_question" UNIQUE ("player_id", "question_id"),
        CONSTRAINT "FK_answers_session" FOREIGN KEY ("session_id")
          REFERENCES "quiz_sessions"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_answers_question" FOREIGN KEY ("question_id")
          REFERENCES "questions"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_answers_player" FOREIGN KEY ("player_id")
          REFERENCES "players"("id") ON DELETE CASCADE
      )
    `);

  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "answers"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "players"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "questions"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "quiz_sessions"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "admins"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "quiz_sessions_status_enum"`);
  }
}
