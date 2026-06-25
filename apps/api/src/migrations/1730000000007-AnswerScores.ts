import { MigrationInterface, QueryRunner } from 'typeorm';

export class AnswerScores1730000000007 implements MigrationInterface {
  name = 'AnswerScores1730000000007';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "answers" ADD "score" integer
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "answers" DROP COLUMN "score"`);
  }
}
