import { MigrationInterface, QueryRunner } from 'typeorm';

export class Rounds1730000000003 implements MigrationInterface {
  name = 'Rounds1730000000003';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "rounds" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "title" character varying(200) NOT NULL,
        "order" integer NOT NULL,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_rounds" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`ALTER TABLE "questions" ADD "round_id" uuid`);

    await queryRunner.query(`
      INSERT INTO "rounds" ("title", "order")
      VALUES ('Раунд 1', 1)
    `);

    await queryRunner.query(`
      UPDATE "questions"
      SET "round_id" = (SELECT "id" FROM "rounds" ORDER BY "order" ASC LIMIT 1)
      WHERE "round_id" IS NULL
    `);

    await queryRunner.query(`
      ALTER TABLE "questions"
      ALTER COLUMN "round_id" SET NOT NULL
    `);

    await queryRunner.query(`
      ALTER TABLE "questions"
      ADD CONSTRAINT "FK_questions_round"
      FOREIGN KEY ("round_id") REFERENCES "rounds"("id") ON DELETE CASCADE
    `);

    await queryRunner.query(`
      ALTER TABLE "quiz_sessions" ADD "current_round_id" uuid
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "quiz_sessions" DROP COLUMN "current_round_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "questions" DROP CONSTRAINT "FK_questions_round"`,
    );
    await queryRunner.query(`ALTER TABLE "questions" DROP COLUMN "round_id"`);
    await queryRunner.query(`DROP TABLE "rounds"`);
  }
}
