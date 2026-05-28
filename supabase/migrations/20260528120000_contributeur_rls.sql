-- Phase 3b-3 — RLS Server Actions du worker `contributeur`
-- ─────────────────────────────────────────────────────────────────────
-- Active Row Level Security sur les tables touchées par les Server Actions
-- du worker contributeur. Toutes les politiques utilisent un join sur
-- `utilisateurs.supabase_uid = auth.uid()::text` pour résoudre le rôle
-- métier (Payload `utilisateurs.role`) à partir du Supabase auth UID.
--
-- ⚠ À APPLIQUER MANUELLEMENT VIA LE SQL EDITOR SUPABASE (review humaine).
-- Vérifiez d'abord les politiques existantes avec :
--   SELECT schemaname, tablename, policyname, cmd
--     FROM pg_policies
--    WHERE schemaname = 'public'
--    ORDER BY tablename, policyname;
--
-- Toutes les CREATE POLICY sont guardées par `IF NOT EXISTS` pour permettre
-- une ré-exécution idempotente.
--
-- DOWN :
--   ALTER TABLE annonces           DISABLE ROW LEVEL SECURITY;
--   ALTER TABLE evenements         DISABLE ROW LEVEL SECURITY;
--   ALTER TABLE evenements_rels    DISABLE ROW LEVEL SECURITY;
--   ALTER TABLE vie_paroisse       DISABLE ROW LEVEL SECURITY;
--   ALTER TABLE moderation_tickets DISABLE ROW LEVEL SECURITY;
--   ALTER TABLE audit_logs         DISABLE ROW LEVEL SECURITY;
--   ALTER TABLE notifications      DISABLE ROW LEVEL SECURITY;
--   -- (puis DROP POLICY ... pour chaque policy créée ci-dessous)
-- ─────────────────────────────────────────────────────────────────────

-- ─── Helper : SECURITY DEFINER pour résoudre rôle + payloadId ────────
-- Évite la duplication de subqueries dans chaque policy. Returns the
-- row id (Payload utilisateurs.id) + role enum text for the current
-- auth.uid(). NULL if the user has no `utilisateurs` row yet.

CREATE OR REPLACE FUNCTION public.current_payload_user()
RETURNS TABLE (id integer, role text, paroisse_ids integer[])
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT u.id,
         u.role::text,
         COALESCE(
           ARRAY(
             SELECT r.paroisses_id
               FROM utilisateurs_rels r
              WHERE r.parent_id = u.id
                AND r.path = 'paroissesContrib'
                AND r.paroisses_id IS NOT NULL
           ),
           ARRAY[]::integer[]
         )
    FROM utilisateurs u
   WHERE u.supabase_uid = auth.uid()::text
   LIMIT 1;
$$;

GRANT EXECUTE ON FUNCTION public.current_payload_user() TO authenticated;

-- ─── annonces ────────────────────────────────────────────────────────
ALTER TABLE annonces ENABLE ROW LEVEL SECURITY;

-- SELECT : authentifié uniquement (le shell contributeur est privé).
-- Le frontend paroissien public utilise le service_role, hors RLS.
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='annonces' AND policyname='annonces_select_authed') THEN
    CREATE POLICY annonces_select_authed ON annonces
      FOR SELECT TO authenticated
      USING (auth.uid() IS NOT NULL);
  END IF;
END $$;

-- INSERT : tout user authentifié avec rôle admin/pretre/moderateur/contributeur
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='annonces' AND policyname='annonces_insert_staff') THEN
    CREATE POLICY annonces_insert_staff ON annonces
      FOR INSERT TO authenticated
      WITH CHECK (
        EXISTS (
          SELECT 1 FROM public.current_payload_user() u
           WHERE u.role IN ('super-admin', 'pretre', 'moderateur', 'contributeur')
        )
      );
  END IF;
END $$;

-- UPDATE : auteur OU admin/pretre/moderateur
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='annonces' AND policyname='annonces_update_owner_or_admin') THEN
    CREATE POLICY annonces_update_owner_or_admin ON annonces
      FOR UPDATE TO authenticated
      USING (
        EXISTS (
          SELECT 1 FROM public.current_payload_user() u
           WHERE u.role IN ('super-admin', 'pretre', 'moderateur')
              OR u.id = annonces.auteur_id
        )
      )
      WITH CHECK (
        EXISTS (
          SELECT 1 FROM public.current_payload_user() u
           WHERE u.role IN ('super-admin', 'pretre', 'moderateur')
              OR u.id = annonces.auteur_id
        )
      );
  END IF;
END $$;

-- DELETE : admin/pretre uniquement
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='annonces' AND policyname='annonces_delete_admin') THEN
    CREATE POLICY annonces_delete_admin ON annonces
      FOR DELETE TO authenticated
      USING (
        EXISTS (
          SELECT 1 FROM public.current_payload_user() u
           WHERE u.role IN ('super-admin', 'pretre')
        )
      );
  END IF;
END $$;

-- ─── evenements + evenements_rels ───────────────────────────────────
ALTER TABLE evenements ENABLE ROW LEVEL SECURITY;
ALTER TABLE evenements_rels ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='evenements' AND policyname='evenements_select_all') THEN
    CREATE POLICY evenements_select_all ON evenements
      FOR SELECT TO authenticated
      USING (true);
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='evenements' AND policyname='evenements_insert_staff') THEN
    CREATE POLICY evenements_insert_staff ON evenements
      FOR INSERT TO authenticated
      WITH CHECK (
        EXISTS (
          SELECT 1 FROM public.current_payload_user() u
           WHERE u.role IN ('super-admin', 'pretre', 'contributeur')
        )
      );
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='evenements' AND policyname='evenements_update_staff') THEN
    CREATE POLICY evenements_update_staff ON evenements
      FOR UPDATE TO authenticated
      USING (
        EXISTS (
          SELECT 1 FROM public.current_payload_user() u
           WHERE u.role IN ('super-admin', 'pretre', 'moderateur', 'contributeur')
        )
      );
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='evenements' AND policyname='evenements_delete_admin') THEN
    CREATE POLICY evenements_delete_admin ON evenements
      FOR DELETE TO authenticated
      USING (
        EXISTS (
          SELECT 1 FROM public.current_payload_user() u
           WHERE u.role IN ('super-admin', 'pretre')
        )
      );
  END IF;
END $$;

-- evenements_rels : suit les permissions de la table parent
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='evenements_rels' AND policyname='evenements_rels_select_all') THEN
    CREATE POLICY evenements_rels_select_all ON evenements_rels
      FOR SELECT TO authenticated USING (true);
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='evenements_rels' AND policyname='evenements_rels_write_staff') THEN
    CREATE POLICY evenements_rels_write_staff ON evenements_rels
      FOR ALL TO authenticated
      USING (
        EXISTS (
          SELECT 1 FROM public.current_payload_user() u
           WHERE u.role IN ('super-admin', 'pretre', 'contributeur')
        )
      )
      WITH CHECK (
        EXISTS (
          SELECT 1 FROM public.current_payload_user() u
           WHERE u.role IN ('super-admin', 'pretre', 'contributeur')
        )
      );
  END IF;
END $$;

-- ─── vie_paroisse ────────────────────────────────────────────────────
ALTER TABLE vie_paroisse ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='vie_paroisse' AND policyname='vie_paroisse_select_authed') THEN
    CREATE POLICY vie_paroisse_select_authed ON vie_paroisse
      FOR SELECT TO authenticated USING (true);
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='vie_paroisse' AND policyname='vie_paroisse_insert_staff') THEN
    CREATE POLICY vie_paroisse_insert_staff ON vie_paroisse
      FOR INSERT TO authenticated
      WITH CHECK (
        EXISTS (
          SELECT 1 FROM public.current_payload_user() u
           WHERE u.role IN ('super-admin', 'pretre', 'contributeur')
        )
      );
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='vie_paroisse' AND policyname='vie_paroisse_update_admin') THEN
    CREATE POLICY vie_paroisse_update_admin ON vie_paroisse
      FOR UPDATE TO authenticated
      USING (
        EXISTS (
          SELECT 1 FROM public.current_payload_user() u
           WHERE u.role IN ('super-admin', 'pretre')
        )
      );
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='vie_paroisse' AND policyname='vie_paroisse_delete_admin') THEN
    CREATE POLICY vie_paroisse_delete_admin ON vie_paroisse
      FOR DELETE TO authenticated
      USING (
        EXISTS (
          SELECT 1 FROM public.current_payload_user() u
           WHERE u.role IN ('super-admin', 'pretre')
        )
      );
  END IF;
END $$;

-- ─── moderation_tickets ──────────────────────────────────────────────
ALTER TABLE moderation_tickets ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='moderation_tickets' AND policyname='moderation_tickets_select_staff') THEN
    CREATE POLICY moderation_tickets_select_staff ON moderation_tickets
      FOR SELECT TO authenticated
      USING (
        EXISTS (
          SELECT 1 FROM public.current_payload_user() u
           WHERE u.role IN ('super-admin', 'pretre', 'moderateur')
              OR u.id = moderation_tickets.signale_par_id
        )
      );
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='moderation_tickets' AND policyname='moderation_tickets_insert_any_authed') THEN
    CREATE POLICY moderation_tickets_insert_any_authed ON moderation_tickets
      FOR INSERT TO authenticated
      WITH CHECK (auth.uid() IS NOT NULL);
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='moderation_tickets' AND policyname='moderation_tickets_update_moderateur') THEN
    CREATE POLICY moderation_tickets_update_moderateur ON moderation_tickets
      FOR UPDATE TO authenticated
      USING (
        EXISTS (
          SELECT 1 FROM public.current_payload_user() u
           WHERE u.role IN ('super-admin', 'pretre', 'moderateur')
        )
      );
  END IF;
END $$;

-- DELETE : super-admin uniquement
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='moderation_tickets' AND policyname='moderation_tickets_delete_super') THEN
    CREATE POLICY moderation_tickets_delete_super ON moderation_tickets
      FOR DELETE TO authenticated
      USING (
        EXISTS (
          SELECT 1 FROM public.current_payload_user() u
           WHERE u.role = 'super-admin'
        )
      );
  END IF;
END $$;

-- ─── utilisateurs ────────────────────────────────────────────────────
-- ⚠ Politique permissive existante au format Payload — on ajoute
-- uniquement ce qui manque pour le worker contributeur.
ALTER TABLE utilisateurs ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='utilisateurs' AND policyname='utilisateurs_select_self_or_staff') THEN
    CREATE POLICY utilisateurs_select_self_or_staff ON utilisateurs
      FOR SELECT TO authenticated
      USING (
        utilisateurs.supabase_uid = auth.uid()::text
        OR EXISTS (
          SELECT 1 FROM public.current_payload_user() u
           WHERE u.role IN ('super-admin', 'pretre', 'moderateur', 'contributeur')
        )
      );
  END IF;
END $$;

-- UPDATE self : un utilisateur peut modifier sa propre ligne (profile)
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='utilisateurs' AND policyname='utilisateurs_update_self') THEN
    CREATE POLICY utilisateurs_update_self ON utilisateurs
      FOR UPDATE TO authenticated
      USING (utilisateurs.supabase_uid = auth.uid()::text)
      WITH CHECK (utilisateurs.supabase_uid = auth.uid()::text);
  END IF;
END $$;

-- UPDATE par modérateur : promotion de rôle (verify), levée suspension,
-- archivage. Couvre les Server Actions verifyUserAction + liftSuspensionAction.
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='utilisateurs' AND policyname='utilisateurs_update_moderateur') THEN
    CREATE POLICY utilisateurs_update_moderateur ON utilisateurs
      FOR UPDATE TO authenticated
      USING (
        EXISTS (
          SELECT 1 FROM public.current_payload_user() u
           WHERE u.role IN ('super-admin', 'pretre', 'moderateur')
        )
      );
  END IF;
END $$;

-- ─── audit_logs ──────────────────────────────────────────────────────
-- Table immuable : INSERT autorisé pour tout user authentifié,
-- UPDATE/DELETE refusés. SELECT super-admin uniquement.
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='audit_logs' AND policyname='audit_logs_select_super') THEN
    CREATE POLICY audit_logs_select_super ON audit_logs
      FOR SELECT TO authenticated
      USING (
        EXISTS (
          SELECT 1 FROM public.current_payload_user() u
           WHERE u.role = 'super-admin'
        )
      );
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='audit_logs' AND policyname='audit_logs_insert_authed') THEN
    CREATE POLICY audit_logs_insert_authed ON audit_logs
      FOR INSERT TO authenticated
      WITH CHECK (auth.uid() IS NOT NULL);
  END IF;
END $$;

-- (Pas de policy UPDATE / DELETE → tous refusés par RLS)

-- ─── notifications ───────────────────────────────────────────────────
-- Activée si la table existe (créée hors Payload, dans une migration séparée).
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname='public' AND tablename='notifications') THEN
    EXECUTE 'ALTER TABLE notifications ENABLE ROW LEVEL SECURITY';

    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='notifications' AND policyname='notifications_select_owner') THEN
      EXECUTE $POL$
        CREATE POLICY notifications_select_owner ON notifications
          FOR SELECT TO authenticated
          USING (
            EXISTS (
              SELECT 1 FROM public.current_payload_user() u
               WHERE u.id = notifications.user_id
            )
          )
      $POL$;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='notifications' AND policyname='notifications_update_owner') THEN
      EXECUTE $POL$
        CREATE POLICY notifications_update_owner ON notifications
          FOR UPDATE TO authenticated
          USING (
            EXISTS (
              SELECT 1 FROM public.current_payload_user() u
               WHERE u.id = notifications.user_id
            )
          )
      $POL$;
    END IF;
  END IF;
END $$;

-- ─── Fin migration ───────────────────────────────────────────────────
-- Sanity check post-application — exécutez :
--   SELECT tablename, COUNT(*) AS policies
--     FROM pg_policies
--    WHERE schemaname='public'
--      AND tablename IN ('annonces','evenements','evenements_rels','vie_paroisse',
--                        'moderation_tickets','utilisateurs','audit_logs','notifications')
--    GROUP BY tablename
--    ORDER BY tablename;
