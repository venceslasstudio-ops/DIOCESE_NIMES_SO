import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "digest_runs"
      ADD COLUMN IF NOT EXISTS "cancelled_by_id" integer;

    ALTER TABLE "digest_runs"
      ADD CONSTRAINT "digest_runs_cancelled_by_id_utilisateurs_id_fk"
      FOREIGN KEY ("cancelled_by_id")
      REFERENCES "public"."utilisateurs"("id")
      ON DELETE set null
      ON UPDATE no action;

    CREATE INDEX IF NOT EXISTS "digest_runs_cancelled_by_idx"
      ON "digest_runs" USING btree ("cancelled_by_id");
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "digest_runs"
      DROP CONSTRAINT IF EXISTS "digest_runs_cancelled_by_id_utilisateurs_id_fk";
    DROP INDEX IF EXISTS "digest_runs_cancelled_by_idx";
    ALTER TABLE "digest_runs"
      DROP COLUMN IF EXISTS "cancelled_by_id";
  `)
}
