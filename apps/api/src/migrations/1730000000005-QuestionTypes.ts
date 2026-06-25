import { MigrationInterface, QueryRunner } from 'typeorm';

export class QuestionTypes1730000000005 implements MigrationInterface {
  name = 'QuestionTypes1730000000005';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TYPE "questions_type_enum" AS ENUM('TEXT', 'CHOICE')
    `);
    await queryRunner.query(`
      ALTER TABLE "questions" ADD "type" "questions_type_enum" NOT NULL DEFAULT 'TEXT'
    `);
    await queryRunner.query(`
      CREATE TABLE "question_options" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "question_id" uuid NOT NULL,
        "text" text NOT NULL,
        "order" integer NOT NULL,
        CONSTRAINT "PK_question_options" PRIMARY KEY ("id"),
        CONSTRAINT "FK_question_options_question" FOREIGN KEY ("question_id")
          REFERENCES "questions"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_question_options_question_id" ON "question_options" ("question_id")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_question_options_question_id"`);
    await queryRunner.query(`DROP TABLE "question_options"`);
    await queryRunner.query(`ALTER TABLE "questions" DROP COLUMN "type"`);
    await queryRunner.query(`DROP TYPE "questions_type_enum"`);
  }
}
