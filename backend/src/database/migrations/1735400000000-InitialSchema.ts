import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1735400000000 implements MigrationInterface {
  name = 'InitialSchema1735400000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "users" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "name" character varying(100) NOT NULL,
        "email" character varying(150) NOT NULL,
        "password" character varying(255) NOT NULL,
        "department" character varying(50) NOT NULL DEFAULT 'Sourcing',
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_users_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_users_email" UNIQUE ("email")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "supplies" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "batch_code" character varying(40) NOT NULL,
        "commodity" character varying(20) NOT NULL,
        "grade" character varying(60) NOT NULL,
        "origin" character varying(100) NOT NULL,
        "farmer_group" character varying(150) NOT NULL,
        "quantity_kg" numeric(12,2) NOT NULL,
        "packaging" character varying(80) NOT NULL DEFAULT '25 kg jute bags',
        "moisture_pct" numeric(5,2),
        "port" character varying(50) NOT NULL DEFAULT 'Surabaya',
        "status" character varying(20) NOT NULL DEFAULT 'ON_SCHEDULE',
        "eta_date" date,
        "notes" text,
        "created_by_id" uuid,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_supplies_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_supplies_batch_code" UNIQUE ("batch_code"),
        CONSTRAINT "FK_supplies_created_by" FOREIGN KEY ("created_by_id")
          REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION
      )
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "sample_requests" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "buyer_name" character varying(120) NOT NULL,
        "company_name" character varying(150) NOT NULL,
        "country" character varying(80) NOT NULL,
        "buyer_email" character varying(150) NOT NULL,
        "whatsapp" character varying(40),
        "commodity" character varying(20) NOT NULL,
        "grade" character varying(60) NOT NULL,
        "sample_weight_g" integer NOT NULL DEFAULT 500,
        "est_monthly_volume_kg" integer,
        "courier" character varying(30) NOT NULL DEFAULT 'PENDING',
        "tracking_number" character varying(80),
        "status" character varying(20) NOT NULL DEFAULT 'NEW_INQUIRY',
        "notes" text,
        "handled_by_id" uuid,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_sample_requests_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_sample_requests_handled_by" FOREIGN KEY ("handled_by_id")
          REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION
      )
    `);

    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_supplies_commodity_status" ON "supplies" ("commodity", "status")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_sample_requests_commodity_status" ON "sample_requests" ("commodity", "status")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_sample_requests_commodity_status"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_supplies_commodity_status"`,
    );
    await queryRunner.query(`DROP TABLE IF EXISTS "sample_requests"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "supplies"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "users"`);
  }
}
