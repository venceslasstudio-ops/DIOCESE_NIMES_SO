import { unstable_cache } from 'next/cache'
import { createAnonClient } from '../supabase/server'
import type { HomelieRow, Homelie } from '../supabase/types'

function mapHomelie(row: HomelieRow, audioUrl: string | null = null): Homelie {
  return {
    id: row.id,
    titre: row.titre,
    slug: row.slug,
    pretre: row.pretre,
    paroisseId: row.paroisse_id,
    date: row.date,
    audioUrl,
    audioDuration: null,
    transcript: row.transcript,
    updatedAt: row.updated_at,
  }
}

export const getAllHomelies = unstable_cache(
  async (paroisseId?: number | null): Promise<Homelie[]> => {
    const supabase = createAnonClient()
    let q = supabase.from('homelies').select('*').order('date', { ascending: false }).limit(50)
    if (paroisseId) q = q.eq('paroisse_id', paroisseId)
    const { data, error } = await q
    if (error) {
      // eslint-disable-next-line no-console
      console.error('[get-homelies] supabase error', error.message)
      return []
    }
    const rows = (data ?? []) as HomelieRow[]
    // Bulk lookup des médias audio.
    const audioIds = rows
      .map((r) => r.audio_id)
      .filter((id): id is number => typeof id === 'number')
    const audioMap = new Map<number, string>()
    if (audioIds.length > 0) {
      const { data: medias } = await supabase.from('medias').select('id,url').in('id', audioIds)
      ;(medias ?? []).forEach((m) => {
        const row = m as { id: number; url: string | null }
        if (row.url) audioMap.set(row.id, row.url)
      })
    }
    return rows.map((r) => mapHomelie(r, r.audio_id ? (audioMap.get(r.audio_id) ?? null) : null))
  },
  ['homelies-all'],
  { tags: ['homelies'], revalidate: 3600 },
)

export const getHomelieBySlug = unstable_cache(
  async (slug: string): Promise<Homelie | null> => {
    const supabase = createAnonClient()
    const { data, error } = await supabase
      .from('homelies')
      .select('*')
      .eq('slug', slug)
      .limit(1)
      .maybeSingle()
    if (error) {
      // eslint-disable-next-line no-console
      console.error('[get-homelie-by-slug] supabase error', error.message)
      return null
    }
    if (!data) return null
    const row = data as HomelieRow
    let audioUrl: string | null = null
    if (row.audio_id) {
      const { data: media } = await supabase
        .from('medias')
        .select('url')
        .eq('id', row.audio_id)
        .maybeSingle()
      audioUrl = (media as { url?: string | null } | null)?.url ?? null
    }
    return mapHomelie(row, audioUrl)
  },
  ['homelie-by-slug'],
  { tags: ['homelies'], revalidate: 3600 },
)
