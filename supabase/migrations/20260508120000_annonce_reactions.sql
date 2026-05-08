-- ─────────────────────────────────────────────────────────────
-- Story 2.6 — Réactions emoji sur les annonces
-- ─────────────────────────────────────────────────────────────
-- Contrainte d'unicité : 1 réaction par emoji par utilisateur par annonce.
-- annonce_id est TEXT pour correspondre au format Payload document ID (int converti en string).
-- RLS : SELECT public, INSERT/DELETE uniquement pour auth.uid() = user_id.
-- REPLICA IDENTITY FULL : requis pour que le filtre Realtime postgres_changes
--   s'applique côté serveur sur les événements DELETE (colonne annonce_id visible dans WAL).
-- ─────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS annonce_reactions (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  annonce_id  TEXT        NOT NULL,
  user_id     UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  emoji       TEXT        NOT NULL CHECK (emoji IN ('🕊️','🙏','❤️','✝️')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (annonce_id, user_id, emoji)
);

ALTER TABLE annonce_reactions REPLICA IDENTITY FULL;

CREATE INDEX IF NOT EXISTS idx_reactions_annonce ON annonce_reactions(annonce_id);

-- Row Level Security
ALTER TABLE annonce_reactions ENABLE ROW LEVEL SECURITY;

-- SELECT : tout le monde peut lire (compteurs publics)
CREATE POLICY "reactions_select_public"
  ON annonce_reactions
  FOR SELECT
  USING (true);

-- INSERT : uniquement l'utilisateur authentifié pour ses propres réactions
CREATE POLICY "reactions_insert_own"
  ON annonce_reactions
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- DELETE : uniquement l'utilisateur authentifié pour ses propres réactions
CREATE POLICY "reactions_delete_own"
  ON annonce_reactions
  FOR DELETE
  USING (auth.uid() = user_id);

-- Activer Realtime pour la table (requis pour les subscriptions postgres_changes)
-- Bloc conditionnel pour idempotence (évite "already member of publication" au rejeu)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'annonce_reactions'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE annonce_reactions;
  END IF;
END;
$$;

-- ─────────────────────────────────────────────────────────────
-- DOWN :
--   DROP TABLE IF EXISTS annonce_reactions CASCADE;
-- ─────────────────────────────────────────────────────────────
