import 'server-only'
import { unstable_cache } from 'next/cache'
import { createServerClient } from '@/lib/supabase/server'
import type { HomelieRow } from '@/lib/supabase/types'
import type { ParishSlug } from '@/lib/constants/parishes'
import { getParoisseIndex } from './get-paroisses'

export type HomelieListItem = {
  id: number
  slug: string | null
  titre: string
  pretre: string
  date: string
  paroisseSlug: ParishSlug | null
  paroisseNom: string
  audioUrl: string | null
  hasAudio: boolean
}

export async function getHomelies(opts: {
  paroisseIds?: number[]
  limit?: number
}): Promise<HomelieListItem[]> {
  return unstable_cache(
    async () => {
      const supabase = await createServerClient()
      let q = supabase
        .from('homelies')
        .select('id, titre, slug, pretre, paroisse_id, date, audio_id, updated_at')
        .order('date', { ascending: false })
        .limit(opts.limit ?? 50)
      if (opts.paroisseIds && opts.paroisseIds.length > 0) q = q.in('paroisse_id', opts.paroisseIds)
      const { data, error } = await q
      if (error) {
        // eslint-disable-next-line no-console
        console.error('[contrib/get-homelies] error', error.message)
        return []
      }
      const rows = (data ?? []) as HomelieRow[]
      if (rows.length === 0) return []
      const paroissesIdx = await getParoisseIndex()
      const audioIds = rows
        .map((r) => r.audio_id)
        .filter((id): id is number => typeof id === 'number')
      const audioMap = new Map<number, string>()
      if (audioIds.length > 0) {
        const { data: medias } = await supabase.from('medias').select('id, url').in('id', audioIds)
        ;((medias ?? []) as { id: number; url: string | null }[]).forEach((m) => {
          if (m.url) audioMap.set(m.id, m.url)
        })
      }
      return rows.map((row) => {
        const par = row.paroisse_id ? paroissesIdx.get(row.paroisse_id) : null
        return {
          id: row.id,
          slug: row.slug,
          titre: row.titre,
          pretre: row.pretre ?? '—',
          date: row.date,
          paroisseSlug: par?.slug ?? null,
          paroisseNom: par?.nom ?? '5 paroisses',
          audioUrl: row.audio_id ? (audioMap.get(row.audio_id) ?? null) : null,
          hasAudio: Boolean(row.audio_id),
        }
      })
    },
    [
      'contrib-homelies',
      String(opts.paroisseIds?.sort().join(',') ?? ''),
      String(opts.limit ?? 50),
    ],
    { revalidate: 60, tags: ['homelies'] },
  )()
}
