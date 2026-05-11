import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE annonces        ADD COLUMN IF NOT EXISTS notif_dispatched_at timestamp with time zone;
    ALTER TABLE homelies        ADD COLUMN IF NOT EXISTS notif_dispatched_at timestamp with time zone;
    ALTER TABLE evenements      ADD COLUMN IF NOT EXISTS notif_dispatched_at timestamp with time zone;
    ALTER TABLE missions        ADD COLUMN IF NOT EXISTS notif_dispatched_at timestamp with time zone;
    ALTER TABLE intentions_priere ADD COLUMN IF NOT EXISTS notif_dispatched_at timestamp with time zone;
    ALTER TABLE vie_paroisse    ADD COLUMN IF NOT EXISTS notif_dispatched_at timestamp with time zone;
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE annonces        DROP COLUMN IF EXISTS notif_dispatched_at;
    ALTER TABLE homelies        DROP COLUMN IF EXISTS notif_dispatched_at;
    ALTER TABLE evenements      DROP COLUMN IF EXISTS notif_dispatched_at;
    ALTER TABLE missions        DROP COLUMN IF EXISTS notif_dispatched_at;
    ALTER TABLE intentions_priere DROP COLUMN IF EXISTS notif_dispatched_at;
    ALTER TABLE vie_paroisse    DROP COLUMN IF EXISTS notif_dispatched_at;
  `)
}
