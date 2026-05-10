-- Migration : Messagerie privée (Story 4-10)
-- Tables : conversations, messages
-- ⚠️ Appliquer via SQL Editor Supabase Dashboard ou psql Session Pooler
--    PAS via Supabase CLI (`supabase db push` ne fonctionne pas pour auth.users FK)

-- ─────────────────────────────────────────────────────────────
-- DOWN (rollback manuel si besoin)
-- ─────────────────────────────────────────────────────────────
-- ALTER PUBLICATION supabase_realtime DROP TABLE conversations, messages;
-- DROP TABLE IF EXISTS messages;
-- DROP TABLE IF EXISTS conversations;
-- DROP FUNCTION IF EXISTS increment_unread(UUID, TEXT, INT);

-- ─────────────────────────────────────────────────────────────
-- Functions
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION increment_unread(conv_id UUID, field_name TEXT, amount INT)
RETURNS VOID LANGUAGE plpgsql AS $$
BEGIN
  IF field_name = 'unread_count_1' THEN
    UPDATE conversations SET unread_count_1 = unread_count_1 + amount WHERE id = conv_id;
  ELSIF field_name = 'unread_count_2' THEN
    UPDATE conversations SET unread_count_2 = unread_count_2 + amount WHERE id = conv_id;
  END IF;
END;
$$;

-- ─────────────────────────────────────────────────────────────
-- Table conversations
-- ─────────────────────────────────────────────────────────────
CREATE TABLE conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  participant_1_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  participant_2_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  last_message_at TIMESTAMPTZ DEFAULT NOW(),
  last_message_preview TEXT,  -- 100 premiers chars du dernier message
  unread_count_1 INT DEFAULT 0,  -- messages non lus pour participant_1
  unread_count_2 INT DEFAULT 0,
  blocked_by UUID REFERENCES auth.users(id),  -- null si non bloqué (story 4-11)
  created_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT no_self_conversation CHECK (participant_1_id <> participant_2_id),
  CONSTRAINT unique_conversation UNIQUE (LEAST(participant_1_id, participant_2_id), GREATEST(participant_1_id, participant_2_id))
);

-- ─────────────────────────────────────────────────────────────
-- Table messages
-- ─────────────────────────────────────────────────────────────
CREATE TABLE messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  content TEXT NOT NULL CHECK (char_length(content) BETWEEN 1 AND 2000),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  deleted_at TIMESTAMPTZ  -- soft delete (null = actif)
);

-- ─────────────────────────────────────────────────────────────
-- Indexes
-- ─────────────────────────────────────────────────────────────
CREATE INDEX idx_messages_conversation_created ON messages(conversation_id, created_at DESC);
CREATE INDEX idx_conversations_participants ON conversations(participant_1_id, participant_2_id);
CREATE INDEX idx_conversations_last_message ON conversations(LEAST(participant_1_id, participant_2_id), last_message_at DESC);

-- ─────────────────────────────────────────────────────────────
-- RLS Policies
-- ─────────────────────────────────────────────────────────────
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "conv_select_participant" ON conversations FOR SELECT
  USING (participant_1_id = auth.uid() OR participant_2_id = auth.uid());

CREATE POLICY "conv_insert_participant" ON conversations FOR INSERT
  WITH CHECK (participant_1_id = auth.uid() OR participant_2_id = auth.uid());

CREATE POLICY "conv_update_participant" ON conversations FOR UPDATE
  USING (participant_1_id = auth.uid() OR participant_2_id = auth.uid());

ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "msg_select_participant" ON messages FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM conversations c
    WHERE c.id = conversation_id
      AND (c.participant_1_id = auth.uid() OR c.participant_2_id = auth.uid())
  ));

CREATE POLICY "msg_insert_sender" ON messages FOR INSERT
  WITH CHECK (
    sender_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM conversations c
      WHERE c.id = conversation_id
        AND (c.participant_1_id = auth.uid() OR c.participant_2_id = auth.uid())
        AND c.blocked_by IS NULL
    )
  );

CREATE POLICY "msg_update_soft_delete" ON messages FOR UPDATE
  USING (
    sender_id = auth.uid()
    AND deleted_at IS NULL
    AND created_at > NOW() - INTERVAL '10 minutes'
  );

-- ─────────────────────────────────────────────────────────────
-- Realtime (nécessaire pour les subscriptions Supabase)
-- ─────────────────────────────────────────────────────────────
ALTER TABLE conversations REPLICA IDENTITY FULL;
ALTER TABLE messages REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE conversations, messages;
