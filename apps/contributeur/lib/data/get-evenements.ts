import 'server-only'
import { unstable_cache } from 'next/cache'
import { createServerClient } from '@/lib/supabase/server'
import type { EvenementRow } from '@/lib/supabase/types'
import type { ParishSlug } from '@/lib/constants/parishes'
import { getParoisseIndex } from './get-paroisses'

export type EvenementListItem = {
  id: number
  slug: string | null
  titre: string
  dateDebut: string
  dateFin: string | null
  lieu: string | null
  categorie: string | null
  categorieSpeciale: string | null
  statut: string | null
  paroisses: { slug: ParishSlug; nom: string; couleur: string }[]
}

interface RelRow {
  parent_id: number
  paroisses_id: number | null
  path: string | null
}

export async function getEvenements(opts: {
  fromIso?: string
  toIso?: string
  paroisseIds?: number[]
  limit?: number
}): Promise<EvenementListItem[]> {
  return unstable_cache(
    async () => {
      const supabase = await createServerClient()
      let q = supabase
        .from('evenements')
        .select('*')
        .order('date_debut', { ascending: true })
        .limit(opts.limit ?? 200)
      if (opts.fromIso) q = q.gte('date_debut', opts.fromIso)
      if (opts.toIso) q = q.lte('date_debut', opts.toIso)
      const { data, error } = await q
      if (error) {
        // eslint-disable-next-line no-console
        console.error('[contrib/get-evenements] error', error.message)
        return []
      }
      const rows = (data ?? []) as EvenementRow[]
      if (rows.length === 0) return []

      const [paroissesIdx, relsByEvent] = await Promise.all([
        getParoisseIndex(),
        fetchEvenementRels(rows.map((r) => r.id)),
      ])

      let mapped = rows.map((row) => {
        const ids = relsByEvent.get(row.id) ?? []
        const paroisses = ids
          .map((pid) => paroissesIdx.get(pid))
          .filter((p): p is NonNullable<typeof p> => Boolean(p))
          .map((p) => ({ slug: p.slug, nom: p.nom, couleur: p.couleur }))
        return {
          id: row.id,
          slug: row.slug,
          titre: row.titre,
          dateDebut: row.date_debut,
          dateFin: row.date_fin,
          lieu: row.lieu,
          categorie: row.categorie,
          categorieSpeciale: row.categorie_speciale,
          statut: row.statut,
          paroisses,
        }
      })

      if (opts.paroisseIds && opts.paroisseIds.length > 0) {
        const set = new Set(opts.paroisseIds)
        mapped = mapped.filter((e) => (relsByEvent.get(e.id) ?? []).some((pid) => set.has(pid)))
      }
      return mapped
    },
    [
      'contrib-evenements',
      opts.fromIso ?? 'all',
      opts.toIso ?? 'all',
      String(opts.paroisseIds?.sort().join(',') ?? ''),
      String(opts.limit ?? 200),
    ],
    { revalidate: 60, tags: ['evenements'] },
  )()
}

async function fetchEvenementRels(eventIds: number[]): Promise<Map<number, number[]>> {
  if (eventIds.length === 0) return new Map()
  const supabase = await createServerClient()
  const { data } = await supabase
    .from('evenements_rels')
    .select('parent_id, paroisses_id, path')
    .in('parent_id', eventIds)
    .eq('path', 'paroisses')
  const map = new Map<number, number[]>()
  ;((data ?? []) as RelRow[]).forEach((r) => {
    if (r.paroisses_id == null) return
    const list = map.get(r.parent_id) ?? []
    list.push(r.paroisses_id)
    map.set(r.parent_id, list)
  })
  return map
}
