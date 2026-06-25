import { MigrationInterface, QueryRunner } from 'typeorm';

export class QuestionImages1730000000006 implements MigrationInterface {
  name = 'QuestionImages1730000000006';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "questions" ADD "image_url" text
    `);
    await queryRunner.query(`
      ALTER TABLE "questions" ADD "hide_text_from_players" boolean NOT NULL DEFAULT false
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "questions" DROP COLUMN "hide_text_from_players"`);
    await queryRunner.query(`ALTER TABLE "questions" DROP COLUMN "image_url"`);
  }
}
