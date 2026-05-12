import { type MigrateUpArgs, type MigrateDownArgs } from '@payloadcms/db-postgres'

export async function up({ payload }: MigrateUpArgs): Promise<void> {
  await payload.db.drizzle.execute(`
    ALTER TABLE "utilisateurs"
      ADD COLUMN IF NOT EXISTS "warnings_count" INTEGER DEFAULT 0,
      ADD COLUMN IF NOT EXISTS "suspended_until" TIMESTAMP WITH TIME ZONE;

    CREATE INDEX IF NOT EXISTS "utilisateurs_suspended_until_idx"
      ON "utilisateurs"("suspended_until")
      WHERE "suspended_until" IS NOT NULL;
  `)
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  await payload.db.drizzle.execute(`
    ALTER TABLE "utilisateurs"
      DROP COLUMN IF EXISTS "warnings_count",
      DROP COLUMN IF EXISTS "suspended_until";
  `)
}
