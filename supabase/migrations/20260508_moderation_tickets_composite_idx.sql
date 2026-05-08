-- ─────────────────────────────────────────────────────────────
-- Story 2-A — Index composite ModerationTickets (anti-doublon 24h)
-- ─────────────────────────────────────────────────────────────
-- Optimise la query anti-doublon 24h dans /api/moderation/signaler :
--   WHERE signale_par_id = $1 AND target_id = $2 AND created_at > $3
-- Sans cet index, la query fait un full scan sur la table moderation_tickets.
--
-- Le nom de table Payload v3 avec Drizzle/PostgreSQL suit le pattern :
--   <collection-slug> → moderation_tickets
-- À ajuster si le nom réel diffère (vérifier via \dt dans psql).

CREATE INDEX IF NOT EXISTS idx_moderation_tickets_signale_par_target
  ON moderation_tickets (signale_par_id, target_id, created_at DESC);

-- DOWN : DROP INDEX IF EXISTS idx_moderation_tickets_signale_par_target;
