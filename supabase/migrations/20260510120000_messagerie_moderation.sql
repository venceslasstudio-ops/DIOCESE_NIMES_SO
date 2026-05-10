-- Migration : Modération messagerie (Story 4-11)
-- Tables : signalements_messages
-- Colonnes ajoutées : messages.nb_signalements, messages.flagge
-- ⚠️ Appliquer via SQL Editor Supabase Dashboard ou psql Session Pooler
--    PAS via Supabase CLI (`supabase db push` ne fonctionne pas pour auth.users FK)

-- ─────────────────────────────────────────────────────────────
-- DOWN (rollback manuel si besoin)
-- ─────────────────────────────────────────────────────────────
-- DROP TABLE IF EXISTS signalements_messages;
-- ALTER TABLE messages DROP COLUMN IF EXISTS nb_signalements;
-- ALTER TABLE messages DROP COLUMN IF EXISTS flagge;

-- ─────────────────────────────────────────────────────────────
-- Table signalements_messages
-- ─────────────────────────────────────────────────────────────
CREATE TABLE signalements_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id UUID NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
  signaleur_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  raison TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT unique_signalement UNIQUE (message_id, signaleur_id)
);

-- ─────────────────────────────────────────────────────────────
-- Colonnes modération sur messages
-- ─────────────────────────────────────────────────────────────
ALTER TABLE messages ADD COLUMN nb_signalements INT DEFAULT 0;
ALTER TABLE messages ADD COLUMN flagge BOOLEAN DEFAULT false;

-- ─────────────────────────────────────────────────────────────
-- Indexes
-- ─────────────────────────────────────────────────────────────
CREATE INDEX idx_signalements_message ON signalements_messages(message_id);
CREATE INDEX idx_signalements_signaleur ON signalements_messages(signaleur_id);
CREATE INDEX idx_messages_flagge ON messages(flagge) WHERE flagge = true;

-- ─────────────────────────────────────────────────────────────
-- RLS Policies
-- ─────────────────────────────────────────────────────────────
ALTER TABLE signalements_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "signalements_select_admin" ON signalements_messages FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM utilisateurs u
      WHERE u.supabase_uid = auth.uid()
        AND u.role IN ('moderateur', 'super-admin', 'pretre')
    )
  );

CREATE POLICY "signalements_insert_participant" ON signalements_messages FOR INSERT
  WITH CHECK (signaleur_id = auth.uid());
