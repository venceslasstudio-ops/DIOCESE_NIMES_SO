import { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'

/**
 * Ajoute les FK manquantes à `payload_locked_documents_rels`.
 *
 * Le dashboard Payload (et toute opération qui scanne les locks d'un global
 * ou itère sur les relations) génère une query qui référence une colonne
 * `<collection>_id` par collection enregistrée. Quand une collection a été
 * ajoutée APRÈS la création initiale de la table, sa colonne `<col>_id` est
 * absente et la query crash avec « column ... does not exist » (PG 42703).
 *
 * Avant ce patch, 13 collections étaient manquantes — toutes celles ajoutées
 * après la migration initiale `20260507_*` (notifications, digest_runs,
 * digest_deliveries, newsletter_subscribers, calendar_tokens, blocked_users,
 * export_jobs, invitation_qr_codes, qr_code_usages, verification_requests,
 * feuilles_paroissiales, campagnes_donations_cache, wp_sync_queue).
 *
 * Cette migration ajoute chaque colonne + sa FK CASCADE + son index, en
 * idempotent (`ADD COLUMN IF NOT EXISTS` + `IF NOT EXISTS` sur les
 * constraints et indexes) — donc rejouable sans risque.
 */

// Collections où la table sous-jacente existe — on ajoute colonne + FK + index.
const MISSING = [
  'notifications',
  'digest_runs',
  'digest_deliveries',
  'newsletter_subscribers',
  'blocked_users',
  'export_jobs',
  'invitation_qr_codes',
  'qr_code_usages',
  'verification_requests',
  'feuilles_paroissiales',
  'campagnes_donations_cache',
  'wp_sync_queue',
] as const

// Collections enregistrées dans payload.config.ts mais SANS table sous-jacente
// (migration historique manquante). Payload référence quand même la colonne
// `<col>_id` dans la query du dashboard → on doit la créer mais sans FK ni
// table parente, sinon dashboard crash avec « column does not exist ».
// Quand la table sera créée (migration ultérieure), ajouter la FK dans une
// nouvelle migration.
const MISSING_NO_FK = ['calendar_tokens'] as const

function buildUpSql(): string {
  const withFk = MISSING.map((tbl) => {
    const col = `${tbl}_id`
    const fkName = `payload_locked_documents_rels_${tbl}_fk`
    const idxName = `payload_locked_documents_rels_${col}_idx`
    return `
      ALTER TABLE "payload_locked_documents_rels"
        ADD COLUMN IF NOT EXISTS "${col}" INTEGER;

      DO $do$ BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint
          WHERE conname = '${fkName}'
            AND conrelid = 'payload_locked_documents_rels'::regclass
        ) THEN
          ALTER TABLE "payload_locked_documents_rels"
            ADD CONSTRAINT "${fkName}"
            FOREIGN KEY ("${col}") REFERENCES "${tbl}"("id") ON DELETE CASCADE;
        END IF;
      END $do$;

      CREATE INDEX IF NOT EXISTS "${idxName}"
        ON "payload_locked_documents_rels" ("${col}");
    `
  }).join('\n')

  const noFk = MISSING_NO_FK.map((tbl) => {
    const col = `${tbl}_id`
    return `
      ALTER TABLE "payload_locked_documents_rels"
        ADD COLUMN IF NOT EXISTS "${col}" INTEGER;
    `
  }).join('\n')

  return withFk + '\n' + noFk
}

function buildDownSql(): string {
  const withFk = MISSING.map((tbl) => {
    const col = `${tbl}_id`
    const fkName = `payload_locked_documents_rels_${tbl}_fk`
    const idxName = `payload_locked_documents_rels_${col}_idx`
    return `
      ALTER TABLE "payload_locked_documents_rels"
        DROP CONSTRAINT IF EXISTS "${fkName}";
      DROP INDEX IF EXISTS "${idxName}";
      ALTER TABLE "payload_locked_documents_rels"
        DROP COLUMN IF EXISTS "${col}";
    `
  }).join('\n')

  const noFk = MISSING_NO_FK.map((tbl) => {
    const col = `${tbl}_id`
    return `ALTER TABLE "payload_locked_documents_rels" DROP COLUMN IF EXISTS "${col}";`
  }).join('\n')

  return withFk + '\n' + noFk
}

export async function up({ payload }: MigrateUpArgs): Promise<void> {
  await payload.db.drizzle.execute(buildUpSql())
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  await payload.db.drizzle.execute(buildDownSql())
}
