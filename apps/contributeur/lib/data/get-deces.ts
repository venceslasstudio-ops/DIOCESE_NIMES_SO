import 'server-only'
import { unstable_cache } from 'next/cache'
import { createServerClient } from '@/lib/supabase/server'
import type { VieParoisseRow, UiStatut } from '@/lib/supabase/types'
import type { ParishSlug } from '@/lib/constants/parishes'
import { getParoisseIndex } from './get-paroisses'

export type DecesItem = {
  id: number
  slug: string | null
  nomPrincipal: string
  dateEvenement: string | null
  paroisseSlug: ParishSlug | null
  paroisseNom: string
  statut: UiStatut
  consentementPublication: boolean
}

export async function getDecesList(opts: {
  paroisseIds?: number[]
  limit?: number
}): Promise<DecesItem[]> {
  return unstable_cache(
    async () => {
      const supabase = await createServerClient()
      let q = supabase
        .from('vie_paroisse')
        .select(
          'id, type, statut, slug, nom_principal, date_evenement, paroisse_id, consentement_publication, created_at, updated_at',
        )
        .eq('type', 'deces')
        .order('date_evenement', { ascending: false, nullsFirst: false })
        .limit(opts.limit ?? 30)
      if (opts.paroisseIds && opts.paroisseIds.length > 0) q = q.in('paroisse_id', opts.paroisseIds)
      const { data, error } = await q
      if (error) {
        // eslint-disable-next-line no-console
        console.error('[contrib/get-deces] error', error.message)
        return []
      }
      const rows = (data ?? []) as VieParoisseRow[]
      if (rows.length === 0) return []
      const paroissesIdx = await getParoisseIndex()
      return rows.map((row) => {
        const par = row.paroisse_id ? paroissesIdx.get(row.paroisse_id) : null
        return {
          id: row.id,
          slug: row.slug,
          nomPrincipal: row.nom_principal ?? '—',
          dateEvenement: row.date_evenement,
          paroisseSlug: par?.slug ?? null,
          paroisseNom: par?.nom ?? '—',
          statut: (row.statut === 'published' ? 'published' : 'draft') as UiStatut,
          consentementPublication: Boolean(row.consentement_publication),
        }
      })
    },
    ['contrib-deces', String(opts.paroisseIds?.sort().join(',') ?? ''), String(opts.limit ?? 30)],
    { revalidate: 60, tags: ['vie-paroisse'] },
  )()
}
