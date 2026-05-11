import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE digest_deliveries ADD COLUMN IF NOT EXISTS complained_at timestamp with time zone;
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE digest_deliveries DROP COLUMN IF EXISTS complained_at;
  `)
}
