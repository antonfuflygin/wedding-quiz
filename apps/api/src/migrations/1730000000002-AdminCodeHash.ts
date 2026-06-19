import { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminCodeHash1730000000002 implements MigrationInterface {
  name = 'AdminCodeHash1730000000002';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "admins" ADD "code_hash" character varying(255)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "admins" DROP COLUMN "code_hash"`);
  }
}
