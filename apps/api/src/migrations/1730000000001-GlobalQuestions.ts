import { MigrationInterface, QueryRunner } from 'typeorm';

export class GlobalQuestions1730000000001 implements MigrationInterface {
  name = 'GlobalQuestions1730000000001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "questions" DROP CONSTRAINT "FK_questions_session"`,
    );
    await queryRunner.query(`ALTER TABLE "questions" DROP COLUMN "session_id"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "questions" ADD "session_id" uuid`,
    );
    await queryRunner.query(`
      UPDATE "questions" q
      SET "session_id" = (
        SELECT s."id" FROM "quiz_sessions" s ORDER BY s."created_at" ASC LIMIT 1
      )
    `);
    await queryRunner.query(
      `ALTER TABLE "questions" ALTER COLUMN "session_id" SET NOT NULL`,
    );
    await queryRunner.query(`
      ALTER TABLE "questions"
      ADD CONSTRAINT "FK_questions_session"
      FOREIGN KEY ("session_id") REFERENCES "quiz_sessions"("id") ON DELETE CASCADE
    `);
  }
}
