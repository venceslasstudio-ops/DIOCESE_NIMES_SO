import { type MigrateUpArgs, type MigrateDownArgs } from '@payloadcms/db-postgres'

// Payload CMS accède via le rôle `postgres` (superuser) qui bypasse le RLS.
// On active le RLS + on révoque PostgREST (anon / authenticated) sur toutes les tables
// qui n'avaient pas encore de protection. payload_kv est déjà couvert par la migration
// 20260514_010000_rls_payload_kv.

const TABLES = [
  '_annonces_v',
  '_evenements_v',
  '_evenements_v_rels',
  '_groupes_v',
  '_groupes_v_version_documents',
  '_missions_v',
  '_missions_v_rels',
  '_missions_v_version_competences',
  'aelf_cache',
  'annonces',
  'audit_logs',
  'bad_word_list',
  'bad_word_list_mots',
  'blocked_users',
  'branding',
  'campagnes_donations_cache',
  'cgu',
  'cgu_historique',
  'confidentialite',
  'confidentialite_historique',
  'contacts_urgence',
  'digest_deliveries',
  'digest_runs',
  'evenements',
  'evenements_rels',
  'export_jobs',
  'feuilles_paroissiales',
  'groupes',
  'groupes_documents',
  'homelies',
  'inscriptions',
  'intentions_priere',
  'invitation_qr_codes',
  'legal_revocation_flag',
  'legal_revocation_flag_affected_docs',
  'legal_texts',
  'medias',
  'mentions_legales',
  'mentions_legales_historique',
  'missions',
  'missions_competences',
  'missions_rels',
  'moderation_tickets',
  'newsletter_subscribers',
  'notifications',
  'paroisses',
  'payload_locked_documents',
  'payload_locked_documents_rels',
  'payload_migrations',
  'payload_preferences',
  'payload_preferences_rels',
  'petites_annonces',
  'qr_code_usages',
  'settings',
  'utilisateurs',
  'utilisateurs_rels',
  'verification_requests',
  'vie_paroisse',
  'wp_sync_queue',
]

export async function up({ payload }: MigrateUpArgs): Promise<void> {
  const stmts = TABLES.flatMap((t) => [
    `ALTER TABLE public.${t} ENABLE ROW LEVEL SECURITY;`,
    `REVOKE ALL ON public.${t} FROM anon;`,
    `REVOKE ALL ON public.${t} FROM authenticated;`,
    `DROP POLICY IF EXISTS "anon_read_${t}" ON public.${t};`,
    `DROP POLICY IF EXISTS "public_read_${t}" ON public.${t};`,
    `DROP POLICY IF EXISTS "all_read_${t}" ON public.${t};`,
  ])

  await payload.db.drizzle.execute(stmts.join('\n'))
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  const stmts = TABLES.flatMap((t) => [
    `ALTER TABLE public.${t} DISABLE ROW LEVEL SECURITY;`,
    `GRANT SELECT ON public.${t} TO anon;`,
    `GRANT SELECT, INSERT, UPDATE, DELETE ON public.${t} TO authenticated;`,
  ])

  await payload.db.drizzle.execute(stmts.join('\n'))
}
