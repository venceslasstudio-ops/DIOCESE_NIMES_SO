import { type MigrateUpArgs, type MigrateDownArgs } from '@payloadcms/db-postgres'

/**
 * Drift Payload → DB : les champs `objectifEuros` / `collecteEuros` ont été
 * ajoutés à la collection Missions (cf. collections/Missions.ts:216,226) sans
 * migration. Conséquence : `/dons` crashait en SSR avec
 * `column missions.objectif_euros does not exist` (PG 42703).
 *
 * Cette migration ajoute les 4 colonnes manquantes (table principale +
 * versioning `_missions_v`). NULL pour `objectif_euros` (champ optionnel,
 * pas de defaultValue), 0 pour `collecte_euros` (defaultValue: 0 dans
 * la collection).
 */
export async function up({ payload }: MigrateUpArgs): Promise<void> {
  await payload.db.drizzle.execute(`
    ALTER TABLE "missions"
      ADD COLUMN IF NOT EXISTS "objectif_euros" numeric,
      ADD COLUMN IF NOT EXISTS "collecte_euros" numeric DEFAULT 0;
    ALTER TABLE "_missions_v"
      ADD COLUMN IF NOT EXISTS "version_objectif_euros" numeric,
      ADD COLUMN IF NOT EXISTS "version_collecte_euros" numeric DEFAULT 0;
  `)
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  await payload.db.drizzle.execute(`
    ALTER TABLE "missions"
      DROP COLUMN IF EXISTS "objectif_euros",
      DROP COLUMN IF EXISTS "collecte_euros";
    ALTER TABLE "_missions_v"
      DROP COLUMN IF EXISTS "version_objectif_euros",
      DROP COLUMN IF EXISTS "version_collecte_euros";
  `)
}
