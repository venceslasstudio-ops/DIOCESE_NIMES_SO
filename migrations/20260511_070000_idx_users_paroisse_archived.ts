import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * Story 5.2 — Ajout d'index composites pour accélérer resolveRecipients.
 *
 * - (paroisse_id, archived) : filtre par paroisse + soft-delete
 * - (paroisses_id, parent_id) sur utilisateurs_rels : jointure paroisseContrib
 */

export async function up({ db, payload: _payload, req: _req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS "idx_users_paroisse_archived" ON "utilisateurs" USING btree ("paroisse_id", "archived");
    CREATE INDEX IF NOT EXISTS "idx_users_rels_paroisses_parent" ON "utilisateurs_rels" USING btree ("paroisses_id", "parent_id");
  `)
}

export async function down({ db, payload: _payload, req: _req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DROP INDEX IF EXISTS "idx_users_paroisse_archived";
    DROP INDEX IF EXISTS "idx_users_rels_paroisses_parent";
  `)
}
