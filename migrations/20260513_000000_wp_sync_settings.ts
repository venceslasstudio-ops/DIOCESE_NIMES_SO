import { type MigrateUpArgs, type MigrateDownArgs } from '@payloadcms/db-postgres'

export async function up({ payload }: MigrateUpArgs): Promise<void> {
  await payload.db.drizzle.execute(`
    ALTER TABLE "settings"
      ADD COLUMN IF NOT EXISTS "wp_sync_enabled" BOOLEAN DEFAULT false;
    ALTER TABLE "settings"
      ADD COLUMN IF NOT EXISTS "wp_auth_mode" VARCHAR DEFAULT 'application-password';
  `)
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  await payload.db.drizzle.execute(`
    ALTER TABLE "settings"
      DROP COLUMN IF EXISTS "wp_sync_enabled";
    ALTER TABLE "settings"
      DROP COLUMN IF EXISTS "wp_auth_mode";
  `)
}
