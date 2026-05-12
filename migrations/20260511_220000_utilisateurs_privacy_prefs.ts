import { type MigrateUpArgs, type MigrateDownArgs } from '@payloadcms/db-postgres'

export async function up({ payload }: MigrateUpArgs): Promise<void> {
  await payload.db.drizzle.execute(`
    ALTER TABLE "utilisateurs"
    ADD COLUMN IF NOT EXISTS "privacy_prefs" JSONB DEFAULT '{"version":1,"profileVisibility":"paroisse","messageFromWhom":"paroisse","vieParoisseDisplay":"initial","searchableInDirectory":false,"showInBenevolatBoard":true,"allowComments":true,"cookies":{"analytics":true,"preferences":true}}'::jsonb;
  `)
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  await payload.db.drizzle.execute(`
    ALTER TABLE "utilisateurs" DROP COLUMN IF EXISTS "privacy_prefs";
  `)
}
