import { type MigrateUpArgs, type MigrateDownArgs } from '@payloadcms/db-postgres'

/**
 * Migration story 9.8 — champ statutEnrichissement sur Paroisses.
 */
export async function up({ payload }: MigrateUpArgs): Promise<void> {
  await payload.db.drizzle.execute(`
    ALTER TABLE "paroisses"
      ADD COLUMN IF NOT EXISTS "statut_enrichissement" VARCHAR DEFAULT 'en-cours';
  `)
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  await payload.db.drizzle.execute(`
    ALTER TABLE "paroisses" DROP COLUMN IF EXISTS "statut_enrichissement";
  `)
}
