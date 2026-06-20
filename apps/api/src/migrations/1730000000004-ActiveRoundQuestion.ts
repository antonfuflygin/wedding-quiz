import { MigrationInterface, QueryRunner } from 'typeorm';

export class ActiveRoundQuestion1730000000004 implements MigrationInterface {
  name = 'ActiveRoundQuestion1730000000004';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "quiz_sessions" ADD "active_round_id" uuid
    `);
    await queryRunner.query(`
      ALTER TABLE "quiz_sessions" ADD "active_question_id" uuid
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "quiz_sessions" DROP COLUMN "active_question_id"
    `);
    await queryRunner.query(`
      ALTER TABLE "quiz_sessions" DROP COLUMN "active_round_id"
    `);
  }
}
