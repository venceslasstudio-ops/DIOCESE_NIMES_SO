import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE utilisateurs ADD COLUMN IF NOT EXISTS appearance_prefs jsonb
    DEFAULT '{"version":1,"theme":"auto","textSize":16,"density":"comfortable","reducedMotion":"auto","liturgicalPaletteOpt":true}'::jsonb;
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE utilisateurs DROP COLUMN IF EXISTS appearance_prefs;
  `)
}
