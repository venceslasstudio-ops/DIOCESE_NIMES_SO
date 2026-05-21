import { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'

/**
 * Suite de `20260521_180000_locked_documents_missing_fks` :
 * ajoute UNIQUEMENT la colonne `calendar_tokens_id` (sans FK ni index) à
 * `payload_locked_documents_rels`, parce que la collection `calendar-tokens`
 * est enregistrée dans `payload.config.ts` mais sa table sous-jacente
 * `calendar_tokens` n'a jamais été créée par les migrations historiques.
 *
 * Sans cette colonne, le dashboard Payload crash à l'init avec :
 *   column "payload_locked_documents__rels"."calendar_tokens_id" does not exist
 *
 * La FK ne peut PAS être ajoutée ici (la table parente n'existe pas). Si
 * la collection `CalendarTokens` est un jour réellement utilisée :
 *   1. Créer une migration qui CREATE TABLE calendar_tokens (...)
 *   2. Puis ajouter la FK : ADD CONSTRAINT payload_locked_documents_rels_calendar_tokens_fk
 */

export async function up({ payload }: MigrateUpArgs): Promise<void> {
  await payload.db.drizzle.execute(`
    ALTER TABLE "payload_locked_documents_rels"
      ADD COLUMN IF NOT EXISTS "calendar_tokens_id" INTEGER;
  `)
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  await payload.db.drizzle.execute(`
    ALTER TABLE "payload_locked_documents_rels"
      DROP COLUMN IF EXISTS "calendar_tokens_id";
  `)
}
