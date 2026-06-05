import { type MigrateUpArgs, type MigrateDownArgs } from '@payloadcms/db-postgres'

/**
 * Durcissement sécurité — résolution des WARN du Supabase database linter.
 *
 * 1. function_search_path_mutable (lint 0011) — les 5 fonctions PL/pgSQL
 *    custom (triggers tsvector + capacité inscriptions) n'avaient pas de
 *    search_path figé. On le pin à `public` (les fonctions auth-bridge
 *    l'avaient déjà). Empêche le détournement de la résolution de noms par
 *    un search_path mutable côté appelant.
 *
 * 2. extension_in_public (lint 0014) — `pg_trgm` était installée dans le
 *    schéma `public`. On la déplace vers le schéma dédié `extensions`. Les
 *    index trigram existants référencent l'opclass par OID → ils continuent
 *    de fonctionner après le déplacement. Aucune requête applicative
 *    n'utilise les opérateurs trigram en clair (la recherche passe par
 *    `search_tsv @@ plainto_tsquery`, cf. lib/search/providers/postgres.ts),
 *    donc pas de souci de résolution d'opérateur hors search_path.
 *
 * 3. anon/authenticated_security_definer_function_executable (lints 0028/0029)
 *    — les 3 fonctions trigger SECURITY DEFINER du bridge auth ne doivent
 *    JAMAIS être appelables via /rest/v1/rpc. On révoque EXECUTE pour
 *    PUBLIC / anon / authenticated (les triggers s'exécutent avec les droits
 *    du propriétaire, indépendamment de ces grants).
 *    `soft_delete_comment` est en revanche légitimement appelée en RPC par
 *    les utilisateurs connectés (app/actions/commentaires.ts) : on garde
 *    `authenticated`, on retire seulement PUBLIC / anon.
 *
 * Note : le WARN `auth_leaked_password_protection` n'est PAS corrigeable en
 * SQL — c'est un toggle projet Supabase Auth (HaveIBeenPwned). À activer dans
 * le dashboard : Authentication → Sign In / Providers → Passwords →
 * « Leaked password protection ».
 */

const SEARCH_PATH_FUNCTIONS = [
  'tsvector_update_annonces()',
  'tsvector_update_homelies()',
  'tsvector_update_evenements()',
  'tsvector_update_groupes()',
  'enforce_inscriptions_capacity()',
]

const AUTH_TRIGGER_FUNCTIONS = [
  'handle_new_auth_user()',
  'handle_auth_user_email_change()',
  'handle_auth_user_deleted()',
]

export async function up({ payload }: MigrateUpArgs): Promise<void> {
  const stmts: string[] = []

  // 1. Pin search_path = public sur les fonctions custom mutables.
  for (const fn of SEARCH_PATH_FUNCTIONS) {
    stmts.push(`ALTER FUNCTION public.${fn} SET search_path = public;`)
  }

  // 2. Déplacer pg_trgm hors du schéma public.
  stmts.push(`CREATE SCHEMA IF NOT EXISTS extensions;`)
  stmts.push(`GRANT USAGE ON SCHEMA extensions TO postgres, anon, authenticated, service_role;`)
  stmts.push(`ALTER EXTENSION pg_trgm SET SCHEMA extensions;`)

  // 3a. Verrouiller les fonctions trigger SECURITY DEFINER du bridge auth.
  for (const fn of AUTH_TRIGGER_FUNCTIONS) {
    stmts.push(`REVOKE EXECUTE ON FUNCTION public.${fn} FROM PUBLIC, anon, authenticated;`)
  }

  // 3b. soft_delete_comment : retirer anon/PUBLIC, conserver authenticated (RPC légitime).
  stmts.push(`REVOKE EXECUTE ON FUNCTION public.soft_delete_comment(uuid) FROM PUBLIC, anon;`)
  stmts.push(`GRANT EXECUTE ON FUNCTION public.soft_delete_comment(uuid) TO authenticated;`)

  await payload.db.drizzle.execute(stmts.join('\n'))
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  const stmts: string[] = []

  // 3b. Restaurer soft_delete_comment pour anon (état antérieur).
  stmts.push(`GRANT EXECUTE ON FUNCTION public.soft_delete_comment(uuid) TO anon, authenticated;`)

  // 3a. Re-grant des fonctions trigger auth (état antérieur, moins sûr).
  for (const fn of AUTH_TRIGGER_FUNCTIONS) {
    stmts.push(`GRANT EXECUTE ON FUNCTION public.${fn} TO anon, authenticated;`)
  }

  // 2. Replacer pg_trgm dans public.
  stmts.push(`ALTER EXTENSION pg_trgm SET SCHEMA public;`)

  // 1. Retirer le search_path figé.
  for (const fn of SEARCH_PATH_FUNCTIONS) {
    stmts.push(`ALTER FUNCTION public.${fn} RESET search_path;`)
  }

  await payload.db.drizzle.execute(stmts.join('\n'))
}
