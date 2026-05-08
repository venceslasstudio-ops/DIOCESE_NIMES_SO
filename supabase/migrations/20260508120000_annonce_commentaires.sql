-- Story 2.7 — Commentaires 1 niveau + édition 5 min + soft delete
-- ─────────────────────────────────────────────────────────────────────
-- DOWN :
--   DROP TABLE IF EXISTS annonce_commentaires CASCADE;
--   DROP FUNCTION IF EXISTS soft_delete_comment(uuid);
--   DROP VIEW IF EXISTS public_profiles;
-- ─────────────────────────────────────────────────────────────────────

-- ─── Table ────────────────────────────────────────────────────────────
CREATE TABLE annonce_commentaires (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  annonce_id  TEXT        NOT NULL,
  user_id     UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  contenu     TEXT        NOT NULL CHECK (char_length(contenu) BETWEEN 1 AND 500),
  edited_at   TIMESTAMPTZ,
  deleted_at  TIMESTAMPTZ,
  is_flagged  BOOLEAN     NOT NULL DEFAULT false,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Index for fast feed + cursor-based pagination
CREATE INDEX idx_comments_annonce
  ON annonce_commentaires (annonce_id, created_at)
  WHERE deleted_at IS NULL;

-- REPLICA IDENTITY FULL so Realtime UPDATE events carry the full row
ALTER TABLE annonce_commentaires REPLICA IDENTITY FULL;

-- ─── Realtime ─────────────────────────────────────────────────────────
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename  = 'annonce_commentaires'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE annonce_commentaires;
  END IF;
END;
$$;

-- ─── RLS ──────────────────────────────────────────────────────────────
ALTER TABLE annonce_commentaires ENABLE ROW LEVEL SECURITY;

-- SELECT public (incl. soft-deleted rows — content masked in app)
CREATE POLICY "comments_select_public" ON annonce_commentaires
  FOR SELECT USING (true);

-- INSERT : authenticated user inserts with their own user_id
CREATE POLICY "comments_insert_own" ON annonce_commentaires
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- UPDATE : 5-minute edit window enforced at DB level
-- (soft delete bypasses this via the SECURITY DEFINER function below)
CREATE POLICY "comments_update_own_5min" ON annonce_commentaires
  FOR UPDATE
  USING  (auth.uid() = user_id AND created_at > now() - interval '5 minutes')
  WITH CHECK (auth.uid() = user_id);

-- DELETE : no policy → all hard-deletes are rejected by RLS
-- (only soft delete via soft_delete_comment() is allowed)

-- ─── Soft-delete SECURITY DEFINER helper ──────────────────────────────
-- Allows users to soft-delete their own comment at any time,
-- bypassing the 5-min UPDATE window (which only covers content edits).
CREATE OR REPLACE FUNCTION soft_delete_comment(p_comment_id UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE annonce_commentaires
     SET deleted_at = now()
   WHERE id         = p_comment_id
     AND user_id    = auth.uid()
     AND deleted_at IS NULL;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'not_found_or_unauthorized' USING ERRCODE = 'P0001';
  END IF;
END;
$$;

-- ─── Public profiles view ──────────────────────────────────────────────
-- Exposes only nom + photo for comment author display.
-- Intentionally bypasses utilisateurs RLS — these fields are public-safe.
-- NOTE: la colonne `photo` n'existe pas encore dans `utilisateurs`
-- (prévue story 6.x). On expose null::text en attendant.
-- À mettre à jour via une nouvelle migration quand la colonne sera ajoutée.
CREATE OR REPLACE VIEW public_profiles AS
SELECT
  supabase_uid::uuid AS user_id,
  nom,
  null::text AS photo
FROM utilisateurs
WHERE supabase_uid IS NOT NULL
  AND supabase_uid ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';

GRANT SELECT ON public_profiles TO anon, authenticated;
