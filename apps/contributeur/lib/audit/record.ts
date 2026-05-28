import 'server-only'

import { createServerClient } from '@/lib/supabase/server'

/**
 * Insert d'une entrée immuable dans `audit_logs`. Best-effort : log les erreurs,
 * ne throw jamais — un échec d'audit ne doit pas casser le write métier.
 *
 * Note schéma DB (Payload `AuditLogs`) :
 *   - user_id      varchar NOT NULL  (Supabase UID ou Payload utilisateurs.id en string)
 *   - action       varchar NOT NULL
 *   - target_type  varchar NOT NULL
 *   - target_id    varchar NOT NULL
 *   - payload_diff jsonb   NOT NULL
 *   - created_at   timestamptz default now()
 *   - updated_at   timestamptz default now()
 *
 * RLS (à appliquer manuellement, cf. supabase/migrations/20260528_contributeur_rls.sql) :
 * INSERT autorisé pour tout user authentifié, UPDATE/DELETE refusés pour tout
 * le monde (table immuable). SELECT super-admin uniquement.
 */
export type AuditEntry = {
  acteurId: string
  action: string
  cible: { type: string; id: string | number }
  details?: Record<string, unknown>
}

export async function recordAuditLog(entry: AuditEntry): Promise<void> {
  try {
    const supabase = await createServerClient()
    const { error } = await supabase.from('audit_logs').insert({
      user_id: entry.acteurId,
      action: entry.action,
      target_type: entry.cible.type,
      target_id: String(entry.cible.id),
      payload_diff: entry.details ?? {},
    })
    if (error) {
      // eslint-disable-next-line no-console
      console.error('[audit] insert failed', {
        message: error.message,
        action: entry.action,
        targetType: entry.cible.type,
        targetId: entry.cible.id,
      })
    }
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('[audit] unexpected error', err)
  }
}
