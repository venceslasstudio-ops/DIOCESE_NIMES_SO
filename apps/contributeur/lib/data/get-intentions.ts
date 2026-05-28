import 'server-only'
import { unstable_cache } from 'next/cache'
import { createServerClient } from '@/lib/supabase/server'
import type { IntentionRow } from '@/lib/supabase/types'

export type IntentionItem = {
  id: number
  texte: string
  anonyme: boolean
  prenom: string | null
  statut: 'pending' | 'approved' | 'rejected'
  flagged: boolean
  createdAt: string
}

export async function getIntentions(opts: {
  statut?: IntentionItem['statut'] | 'toutes'
  limit?: number
}): Promise<IntentionItem[]> {
  return unstable_cache(
    async () => {
      const supabase = await createServerClient()
      let q = supabase
        .from('intentions-priere')
        .select('id, texte, anonyme, prenom, statut, flagged_for_moderation, created_at')
        .order('created_at', { ascending: false })
        .limit(opts.limit ?? 50)
      if (opts.statut && opts.statut !== 'toutes') q = q.eq('statut', opts.statut)
      const { data, error } = await q
      if (error) {
        // Table slug peut être 'intentions_priere' (kebab→snake en DB). Retry avec underscore.
        const { data: data2 } = await supabase
          .from('intentions_priere')
          .select('id, texte, anonyme, prenom, statut, flagged_for_moderation, created_at')
          .order('created_at', { ascending: false })
          .limit(opts.limit ?? 50)
        const rows = (data2 ?? []) as IntentionRow[]
        return rows.map(mapIntention)
      }
      const rows = (data ?? []) as IntentionRow[]
      return rows.map(mapIntention)
    },
    ['contrib-intentions', String(opts.statut ?? 'toutes'), String(opts.limit ?? 50)],
    { revalidate: 30, tags: ['intentions'] },
  )()
}

function mapIntention(row: IntentionRow): IntentionItem {
  return {
    id: row.id,
    texte: row.texte,
    anonyme: Boolean(row.anonyme),
    prenom: row.prenom,
    statut: row.statut ?? 'pending',
    flagged: Boolean(row.flagged_for_moderation),
    createdAt: row.created_at,
  }
}

export async function getIntentionsCount(): Promise<{
  pending: number
  approved: number
  rejected: number
  total: number
}> {
  return unstable_cache(
    async () => {
      const supabase = await createServerClient()
      // Try snake_case fallback first since Payload kebab-case becomes snake_case in DB
      const tryFetch = async (table: string) =>
        supabase.from(table).select('statut', { count: 'exact' })
      let res = await tryFetch('intentions_priere')
      if (res.error) res = await tryFetch('intentions-priere')
      if (res.error) {
        // eslint-disable-next-line no-console
        console.error('[contrib/get-intentions-count] error', res.error.message)
        return { pending: 0, approved: 0, rejected: 0, total: 0 }
      }
      const rows = (res.data ?? []) as { statut: string | null }[]
      let pending = 0
      let approved = 0
      let rejected = 0
      for (const r of rows) {
        if (r.statut === 'pending') pending++
        else if (r.statut === 'approved') approved++
        else if (r.statut === 'rejected') rejected++
      }
      return { pending, approved, rejected, total: rows.length }
    },
    ['contrib-intentions-count'],
    { revalidate: 30, tags: ['intentions'] },
  )()
}
