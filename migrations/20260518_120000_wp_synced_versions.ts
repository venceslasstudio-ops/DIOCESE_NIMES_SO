import { type MigrateUpArgs, type MigrateDownArgs } from '@payloadcms/db-postgres'

/**
 * Fix : la migration 20260513_000100_wp_synced_fields a ajouté les colonnes
 * wp_synced_* uniquement aux tables live (annonces, evenements, homelies).
 * Annonces et Evenements ont le versioning drafts activé → les tables _v
 * doivent miroiter ces colonnes avec le préfixe `version_`. Sinon Payload
 * échoue à créer/upserter un draft (cf. erreur `column "version_wp_synced_status"
 * of relation "_annonces_v" does not exist`).
 *
 * Homelies n'a pas de versions, rien à faire.
 */
export async function up({ payload }: MigrateUpArgs): Promise<void> {
  await payload.db.drizzle.execute(`
    -- _annonces_v
    ALTER TABLE "_annonces_v"
      ADD COLUMN IF NOT EXISTS "version_wp_synced_status" VARCHAR DEFAULT 'pending';
    ALTER TABLE "_annonces_v"
      ADD COLUMN IF NOT EXISTS "version_wp_synced_wp_post_id" VARCHAR;
    ALTER TABLE "_annonces_v"
      ADD COLUMN IF NOT EXISTS "version_wp_synced_wp_url" VARCHAR;
    ALTER TABLE "_annonces_v"
      ADD COLUMN IF NOT EXISTS "version_wp_synced_last_attempt_at" TIMESTAMP WITH TIME ZONE;
    ALTER TABLE "_annonces_v"
      ADD COLUMN IF NOT EXISTS "version_wp_synced_last_error" VARCHAR;
    ALTER TABLE "_annonces_v"
      ADD COLUMN IF NOT EXISTS "version_wp_synced_attempt_count" INTEGER DEFAULT 0;
    ALTER TABLE "_annonces_v"
      ADD COLUMN IF NOT EXISTS "version_wp_synced_synced_at" TIMESTAMP WITH TIME ZONE;

    -- _evenements_v
    ALTER TABLE "_evenements_v"
      ADD COLUMN IF NOT EXISTS "version_wp_synced_status" VARCHAR DEFAULT 'pending';
    ALTER TABLE "_evenements_v"
      ADD COLUMN IF NOT EXISTS "version_wp_synced_wp_post_id" VARCHAR;
    ALTER TABLE "_evenements_v"
      ADD COLUMN IF NOT EXISTS "version_wp_synced_wp_url" VARCHAR;
    ALTER TABLE "_evenements_v"
      ADD COLUMN IF NOT EXISTS "version_wp_synced_last_attempt_at" TIMESTAMP WITH TIME ZONE;
    ALTER TABLE "_evenements_v"
      ADD COLUMN IF NOT EXISTS "version_wp_synced_last_error" VARCHAR;
    ALTER TABLE "_evenements_v"
      ADD COLUMN IF NOT EXISTS "version_wp_synced_attempt_count" INTEGER DEFAULT 0;
    ALTER TABLE "_evenements_v"
      ADD COLUMN IF NOT EXISTS "version_wp_synced_synced_at" TIMESTAMP WITH TIME ZONE;
  `)
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  await payload.db.drizzle.execute(`
    ALTER TABLE "_annonces_v"
      DROP COLUMN IF EXISTS "version_wp_synced_status",
      DROP COLUMN IF EXISTS "version_wp_synced_wp_post_id",
      DROP COLUMN IF EXISTS "version_wp_synced_wp_url",
      DROP COLUMN IF EXISTS "version_wp_synced_last_attempt_at",
      DROP COLUMN IF EXISTS "version_wp_synced_last_error",
      DROP COLUMN IF EXISTS "version_wp_synced_attempt_count",
      DROP COLUMN IF EXISTS "version_wp_synced_synced_at";

    ALTER TABLE "_evenements_v"
      DROP COLUMN IF EXISTS "version_wp_synced_status",
      DROP COLUMN IF EXISTS "version_wp_synced_wp_post_id",
      DROP COLUMN IF EXISTS "version_wp_synced_wp_url",
      DROP COLUMN IF EXISTS "version_wp_synced_last_attempt_at",
      DROP COLUMN IF EXISTS "version_wp_synced_last_error",
      DROP COLUMN IF EXISTS "version_wp_synced_attempt_count",
      DROP COLUMN IF EXISTS "version_wp_synced_synced_at";
  `)
}
