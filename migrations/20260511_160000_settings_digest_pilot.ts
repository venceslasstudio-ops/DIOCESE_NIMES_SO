import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "settings"
      ADD COLUMN IF NOT EXISTS "digest_pilot_emails" jsonb,
      ADD COLUMN IF NOT EXISTS "digest_auto_validate_after_hours" numeric DEFAULT 0;
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "settings"
      DROP COLUMN IF EXISTS "digest_pilot_emails",
      DROP COLUMN IF EXISTS "digest_auto_validate_after_hours";
  `)
}
