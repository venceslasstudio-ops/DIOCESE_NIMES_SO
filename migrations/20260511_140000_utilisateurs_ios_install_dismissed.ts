import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE utilisateurs
    ADD COLUMN IF NOT EXISTS ios_install_dismissed_at timestamp with time zone;
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE utilisateurs DROP COLUMN IF EXISTS ios_install_dismissed_at;
  `)
}
