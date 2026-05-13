import { type MigrateUpArgs, type MigrateDownArgs } from '@payloadcms/db-postgres'

export async function up({ payload }: MigrateUpArgs): Promise<void> {
  await payload.db.drizzle.execute(`
    -- Annonces: wpSynced group
    ALTER TABLE "annonces"
      ADD COLUMN IF NOT EXISTS "wp_synced_status" VARCHAR DEFAULT 'pending';
    ALTER TABLE "annonces"
      ADD COLUMN IF NOT EXISTS "wp_synced_wp_post_id" VARCHAR;
    ALTER TABLE "annonces"
      ADD COLUMN IF NOT EXISTS "wp_synced_wp_url" VARCHAR;
    ALTER TABLE "annonces"
      ADD COLUMN IF NOT EXISTS "wp_synced_last_attempt_at" TIMESTAMP WITH TIME ZONE;
    ALTER TABLE "annonces"
      ADD COLUMN IF NOT EXISTS "wp_synced_last_error" VARCHAR;
    ALTER TABLE "annonces"
      ADD COLUMN IF NOT EXISTS "wp_synced_attempt_count" INTEGER DEFAULT 0;
    ALTER TABLE "annonces"
      ADD COLUMN IF NOT EXISTS "wp_synced_synced_at" TIMESTAMP WITH TIME ZONE;

    -- Evenements: wpSynced group (replace old wp_synced boolean + wp_post_id number)
    ALTER TABLE "evenements"
      ADD COLUMN IF NOT EXISTS "wp_synced_status" VARCHAR DEFAULT 'pending';
    ALTER TABLE "evenements"
      ADD COLUMN IF NOT EXISTS "wp_synced_wp_post_id" VARCHAR;
    ALTER TABLE "evenements"
      ADD COLUMN IF NOT EXISTS "wp_synced_wp_url" VARCHAR;
    ALTER TABLE "evenements"
      ADD COLUMN IF NOT EXISTS "wp_synced_last_attempt_at" TIMESTAMP WITH TIME ZONE;
    ALTER TABLE "evenements"
      ADD COLUMN IF NOT EXISTS "wp_synced_last_error" VARCHAR;
    ALTER TABLE "evenements"
      ADD COLUMN IF NOT EXISTS "wp_synced_attempt_count" INTEGER DEFAULT 0;
    ALTER TABLE "evenements"
      ADD COLUMN IF NOT EXISTS "wp_synced_synced_at" TIMESTAMP WITH TIME ZONE;

    -- Homelies: wpSynced group
    ALTER TABLE "homelies"
      ADD COLUMN IF NOT EXISTS "wp_synced_status" VARCHAR DEFAULT 'pending';
    ALTER TABLE "homelies"
      ADD COLUMN IF NOT EXISTS "wp_synced_wp_post_id" VARCHAR;
    ALTER TABLE "homelies"
      ADD COLUMN IF NOT EXISTS "wp_synced_wp_url" VARCHAR;
    ALTER TABLE "homelies"
      ADD COLUMN IF NOT EXISTS "wp_synced_last_attempt_at" TIMESTAMP WITH TIME ZONE;
    ALTER TABLE "homelies"
      ADD COLUMN IF NOT EXISTS "wp_synced_last_error" VARCHAR;
    ALTER TABLE "homelies"
      ADD COLUMN IF NOT EXISTS "wp_synced_attempt_count" INTEGER DEFAULT 0;
    ALTER TABLE "homelies"
      ADD COLUMN IF NOT EXISTS "wp_synced_synced_at" TIMESTAMP WITH TIME ZONE;
  `)
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  await payload.db.drizzle.execute(`
    ALTER TABLE "annonces"
      DROP COLUMN IF EXISTS "wp_synced_status",
      DROP COLUMN IF EXISTS "wp_synced_wp_post_id",
      DROP COLUMN IF EXISTS "wp_synced_wp_url",
      DROP COLUMN IF EXISTS "wp_synced_last_attempt_at",
      DROP COLUMN IF EXISTS "wp_synced_last_error",
      DROP COLUMN IF EXISTS "wp_synced_attempt_count",
      DROP COLUMN IF EXISTS "wp_synced_synced_at";

    ALTER TABLE "evenements"
      DROP COLUMN IF EXISTS "wp_synced_status",
      DROP COLUMN IF EXISTS "wp_synced_wp_post_id",
      DROP COLUMN IF EXISTS "wp_synced_wp_url",
      DROP COLUMN IF EXISTS "wp_synced_last_attempt_at",
      DROP COLUMN IF EXISTS "wp_synced_last_error",
      DROP COLUMN IF EXISTS "wp_synced_attempt_count",
      DROP COLUMN IF EXISTS "wp_synced_synced_at";

    ALTER TABLE "homelies"
      DROP COLUMN IF EXISTS "wp_synced_status",
      DROP COLUMN IF EXISTS "wp_synced_wp_post_id",
      DROP COLUMN IF EXISTS "wp_synced_wp_url",
      DROP COLUMN IF EXISTS "wp_synced_last_attempt_at",
      DROP COLUMN IF EXISTS "wp_synced_last_error",
      DROP COLUMN IF EXISTS "wp_synced_attempt_count",
      DROP COLUMN IF EXISTS "wp_synced_synced_at";
  `)
}
