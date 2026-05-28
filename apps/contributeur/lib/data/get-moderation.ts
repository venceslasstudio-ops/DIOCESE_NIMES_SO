import 'server-only'
import { unstable_cache } from 'next/cache'
import { createServerClient } from '@/lib/supabase/server'
import type { ModerationTicketRow, AuditLogRow, UtilisateurRow } from '@/lib/supabase/types'

export type SignalementItem = {
  id: number
  type: 'commentaire' | 'annonce' | null
  targetId: string | null
  motif: string | null
  details: string | null
  signalePar: { id: number; nom: string } | null
  statut: 'en_attente' | 'en_traitement' | 'resolu' | 'rejete'
  createdAt: string
}

export async function getSignalements(opts: {
  statut?: SignalementItem['statut'] | 'toutes'
  limit?: number
}): Promise<SignalementItem[]> {
  return unstable_cache(
    async () => {
      const supabase = await createServerClient()
      let q = supabase
        .from('moderation_tickets')
        .select(
          'id, type, target_id, motif, details, signale_par_id, statut, note_moderateur, traite_par_id, created_at, updated_at',
        )
        .order('created_at', { ascending: false })
        .limit(opts.limit ?? 50)
      if (opts.statut && opts.statut !== 'toutes') q = q.eq('statut', opts.statut)
      const { data, error } = await q
      if (error) {
        // eslint-disable-next-line no-console
        console.error('[contrib/get-signalements] error', error.message)
        return []
      }
      const rows = (data ?? []) as ModerationTicketRow[]
      if (rows.length === 0) return []
      const reporterIds = rows
        .map((r) => r.signale_par_id)
        .filter((id): id is number => typeof id === 'number')
      const reporters = new Map<number, string>()
      if (reporterIds.length > 0) {
        const { data: users } = await supabase
          .from('utilisateurs')
          .select('id, nom')
          .in('id', reporterIds)
        ;((users ?? []) as { id: number; nom: string | null }[]).forEach((u) => {
          reporters.set(u.id, u.nom ?? '—')
        })
      }
      return rows.map((row) => ({
        id: row.id,
        type: row.type,
        targetId: row.target_id,
        motif: row.motif,
        details: row.details,
        signalePar: row.signale_par_id
          ? { id: row.signale_par_id, nom: reporters.get(row.signale_par_id) ?? '—' }
          : null,
        statut: row.statut ?? 'en_attente',
        createdAt: row.created_at,
      }))
    },
    ['contrib-signalements', String(opts.statut ?? 'toutes'), String(opts.limit ?? 50)],
    { revalidate: 30, tags: ['moderation'] },
  )()
}

export async function getModerationCounts(): Promise<{
  enAttente: number
  enTraitement: number
  resolu: number
  rejete: number
  urgents: number
  total: number
}> {
  return unstable_cache(
    async () => {
      const supabase = await createServerClient()
      const { data, error } = await supabase
        .from('moderation_tickets')
        .select('statut, motif, created_at')
      if (error) {
        // eslint-disable-next-line no-console
        console.error('[contrib/get-moderation-counts] error', error.message)
        return { enAttente: 0, enTraitement: 0, resolu: 0, rejete: 0, urgents: 0, total: 0 }
      }
      const rows = (data ?? []) as {
        statut: string | null
        motif: string | null
        created_at: string
      }[]
      const day = 24 * 60 * 60 * 1000
      const now = Date.now()
      let enAttente = 0
      let enTraitement = 0
      let resolu = 0
      let rejete = 0
      let urgents = 0
      for (const r of rows) {
        if (r.statut === 'en_attente') enAttente++
        else if (r.statut === 'en_traitement') enTraitement++
        else if (r.statut === 'resolu') resolu++
        else if (r.statut === 'rejete') rejete++
        if (
          r.statut === 'en_attente' &&
          (r.motif === 'inapproprie' || now - new Date(r.created_at).getTime() < day)
        ) {
          urgents++
        }
      }
      return { enAttente, enTraitement, resolu, rejete, urgents, total: rows.length }
    },
    ['contrib-moderation-counts'],
    { revalidate: 30, tags: ['moderation'] },
  )()
}

export type AuditEntry = {
  id: number
  action: string
  targetType: string
  targetId: string
  userId: string
  payloadDiff: Record<string, unknown> | null
  createdAt: string
}

/** Pas de cache : audit log change tout le temps + super-admin only. */
export async function getAuditLog(limit = 100): Promise<AuditEntry[]> {
  const supabase = await createServerClient()
  const { data, error } = await supabase
    .from('audit_logs')
    .select('id, user_id, action, target_type, target_id, payload_diff, created_at')
    .order('created_at', { ascending: false })
    .limit(limit)
  if (error) {
    // eslint-disable-next-line no-console
    console.error('[contrib/get-audit-log] error', error.message)
    return []
  }
  return ((data ?? []) as AuditLogRow[]).map((row) => ({
    id: row.id,
    action: row.action,
    targetType: row.target_type,
    targetId: row.target_id,
    userId: row.user_id,
    payloadDiff: row.payload_diff,
    createdAt: row.created_at,
  }))
}

export type SuspendedUser = {
  id: number
  nom: string
  email: string | null
  photoUrl: string | null
  suspendedUntil: string | null
  warningsCount: number
}

export async function getSuspendedUsers(opts: {
  includeExpired?: boolean
  limit?: number
}): Promise<SuspendedUser[]> {
  return unstable_cache(
    async () => {
      const supabase = await createServerClient()
      let q = supabase
        .from('utilisateurs')
        .select('id, nom, email, photo_url, suspended_until, warnings_count, archived')
        .not('suspended_until', 'is', null)
        .order('suspended_until', { ascending: false })
        .limit(opts.limit ?? 30)
      if (!opts.includeExpired) {
        q = q.gte('suspended_until', new Date().toISOString())
      }
      const { data, error } = await q
      if (error) {
        // eslint-disable-next-line no-console
        console.error('[contrib/get-suspended] error', error.message)
        return []
      }
      return ((data ?? []) as UtilisateurRow[]).map((row) => ({
        id: row.id,
        nom: row.nom ?? '—',
        email: row.email,
        photoUrl: row.photo_url,
        suspendedUntil: row.suspended_until,
        warningsCount: row.warnings_count ?? 0,
      }))
    },
    ['contrib-suspended', opts.includeExpired ? 'all' : 'active', String(opts.limit ?? 30)],
    { revalidate: 60, tags: ['moderation', 'utilisateurs'] },
  )()
}

export async function getSuspendedUserById(id: number): Promise<SuspendedUser | null> {
  const supabase = await createServerClient()
  const { data, error } = await supabase
    .from('utilisateurs')
    .select('id, nom, email, photo_url, suspended_until, warnings_count')
    .eq('id', id)
    .maybeSingle()
  if (error || !data) return null
  const row = data as UtilisateurRow
  return {
    id: row.id,
    nom: row.nom ?? '—',
    email: row.email,
    photoUrl: row.photo_url,
    suspendedUntil: row.suspended_until,
    warningsCount: row.warnings_count ?? 0,
  }
}

export async function getVerificationsPendingCount(): Promise<number> {
  return unstable_cache(
    async () => {
      const supabase = await createServerClient()
      const { count, error } = await supabase
        .from('utilisateurs')
        .select('id', { count: 'exact', head: true })
        .eq('verifie', false)
        .eq('archived', false)
      if (error) return 0
      return count ?? 0
    },
    ['contrib-verifications-pending-count'],
    { revalidate: 60, tags: ['utilisateurs'] },
  )()
}
