import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * Story 5.3 — Index composite notifications.
 *
 * (user_id, read, created_at DESC) pour les requêtes de liste paginée
 * et le compteur de non-lus.
 */

export async function up({ db, payload: _payload, req: _req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "idx_notifications_user_read_createdAt"
    ON "notifications"
    USING btree ("user_id", "read", "created_at" DESC);
  `)
}

export async function down({ db, payload: _payload, req: _req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DROP INDEX IF EXISTS "idx_notifications_user_read_createdAt";
  `)
}
