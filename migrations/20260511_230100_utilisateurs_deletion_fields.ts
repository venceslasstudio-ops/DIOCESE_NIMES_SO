import { type MigrateUpArgs, type MigrateDownArgs } from '@payloadcms/db-postgres'

export async function up({ payload }: MigrateUpArgs): Promise<void> {
  await payload.db.drizzle.execute(`
    ALTER TABLE "utilisateurs"
      ADD COLUMN IF NOT EXISTS "deletion_requested_at" TIMESTAMP WITH TIME ZONE,
      ADD COLUMN IF NOT EXISTS "pending_deletion_at" TIMESTAMP WITH TIME ZONE,
      ADD COLUMN IF NOT EXISTS "pending_deletion_token" VARCHAR(500),
      ADD COLUMN IF NOT EXISTS "deletion_confirmed_at" TIMESTAMP WITH TIME ZONE;

    CREATE INDEX IF NOT EXISTS "utilisateurs_pending_deletion_at_idx"
      ON "utilisateurs"("pending_deletion_at")
      WHERE "pending_deletion_at" IS NOT NULL;
  `)
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  await payload.db.drizzle.execute(`
    ALTER TABLE "utilisateurs"
      DROP COLUMN IF EXISTS "pending_deletion_at",
      DROP COLUMN IF EXISTS "pending_deletion_token",
      DROP COLUMN IF EXISTS "deletion_confirmed_at";
  `)
}
