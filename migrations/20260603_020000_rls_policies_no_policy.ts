import { type MigrateUpArgs, type MigrateDownArgs } from '@payloadcms/db-postgres'

/**
 * Résolution du lint Supabase `rls_enabled_no_policy` (0008) sur les ~60 tables
 * `public`.
 *
 * Contexte : la migration 20260603_000000 a activé le RLS et révoqué tous les
 * grants anon/authenticated sur ces tables. Elles sont donc accédées
 * EXCLUSIVEMENT par Payload (rôle `postgres`, propriétaire → bypass RLS) et par
 * `service_role` (BYPASSRLS). Le RLS actif sans policy = deny-by-default, ce
 * qui est exactement la posture voulue, mais le linter le signale (INFO).
 *
 * Stratégie :
 *  1. `notifications` est consommée en Realtime (postgres_changes) par le rôle
 *     `authenticated` côté client (notifications-list.tsx,
 *     notification-count-store.ts). On lui pose une vraie policy par-utilisateur
 *     (chaque paroissien ne lit QUE ses notifications) + grant SELECT + REPLICA
 *     IDENTITY FULL, ce qui restaure le live (cassé par la révocation du
 *     20260603) ET ferme la fuite d'avant (où, sans RLS, tout connecté pouvait
 *     s'abonner aux notifs des autres). Le mapping auth.uid() (uuid Supabase) →
 *     id Payload (integer) passe par une fonction SECURITY DEFINER en schéma
 *     `private` (NON exposé via PostgREST → pas de nouvelle alerte
 *     security-definer, et la table `utilisateurs` reste fermée).
 *  2. Toutes les autres tables RLS-enabled-sans-policy reçoivent une policy
 *     `deny_all_<table>` explicite (FOR ALL USING (false)). Posture inchangée
 *     (Payload/service_role bypassent), lint résolu, intention documentée.
 *
 * La boucle cible dynamiquement toute table `public` avec RLS actif et 0 policy,
 * donc `notifications` (déjà dotée d'une policy à l'étape 1) en est exclue.
 */

export async function up({ payload }: MigrateUpArgs): Promise<void> {
  // ── 1. notifications : policy par-utilisateur + Realtime sécurisé ──────────
  await payload.db.drizzle.execute(`
    -- Mapping auth.uid() → id Payload, hors schéma exposé PostgREST.
    CREATE SCHEMA IF NOT EXISTS private;
    GRANT USAGE ON SCHEMA private TO authenticated;

    CREATE OR REPLACE FUNCTION private.current_payload_user_id()
      RETURNS integer
      LANGUAGE sql
      STABLE
      SECURITY DEFINER
      SET search_path = public
    AS $$
      SELECT id
      FROM public.utilisateurs
      WHERE supabase_uid = auth.uid()::text
      LIMIT 1
    $$;

    REVOKE ALL ON FUNCTION private.current_payload_user_id() FROM PUBLIC;
    GRANT EXECUTE ON FUNCTION private.current_payload_user_id() TO authenticated;

    -- Realtime : RLS sur UPDATE/DELETE nécessite l'ancienne image complète.
    ALTER TABLE public.notifications REPLICA IDENTITY FULL;

    GRANT SELECT ON public.notifications TO authenticated;

    DROP POLICY IF EXISTS "notifications_select_own" ON public.notifications;
    CREATE POLICY "notifications_select_own"
      ON public.notifications
      FOR SELECT
      TO authenticated
      USING (user_id = private.current_payload_user_id());
  `)

  // ── 2. deny_all sur toute table RLS-enabled sans policy (notifications exclue) ─
  await payload.db.drizzle.execute(`
    DO $$
    DECLARE
      r record;
    BEGIN
      FOR r IN
        SELECT c.relname
        FROM pg_class c
        JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname = 'public'
          AND c.relkind = 'r'
          AND c.relrowsecurity = true
          AND NOT EXISTS (
            SELECT 1 FROM pg_policy p WHERE p.polrelid = c.oid
          )
      LOOP
        EXECUTE format(
          'CREATE POLICY %I ON public.%I FOR ALL USING (false) WITH CHECK (false)',
          'deny_all_' || r.relname,
          r.relname
        );
      END LOOP;
    END $$;
  `)
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  // ── 2. Drop des policies deny_all_* ────────────────────────────────────────
  await payload.db.drizzle.execute(`
    DO $$
    DECLARE
      r record;
    BEGIN
      FOR r IN
        SELECT n.nspname AS schemaname, c.relname AS tablename, p.polname
        FROM pg_policy p
        JOIN pg_class c ON c.oid = p.polrelid
        JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname = 'public'
          AND p.polname LIKE 'deny_all_%'
      LOOP
        EXECUTE format('DROP POLICY %I ON public.%I', r.polname, r.tablename);
      END LOOP;
    END $$;
  `)

  // ── 1. Revert notifications ────────────────────────────────────────────────
  await payload.db.drizzle.execute(`
    DROP POLICY IF EXISTS "notifications_select_own" ON public.notifications;
    REVOKE SELECT ON public.notifications FROM authenticated;
    ALTER TABLE public.notifications REPLICA IDENTITY DEFAULT;
    DROP FUNCTION IF EXISTS private.current_payload_user_id();
  `)
}
