import { unstable_cache } from 'next/cache'
import { createAnonClient } from '../supabase/server'
import type { AnnonceRow, Annonce } from '../supabase/types'

function mapAnnonce(row: AnnonceRow, photoUrl: string | null = null): Annonce {
  return {
    id: row.id,
    titre: row.titre,
    slug: row.slug,
    contenu: row.contenu,
    extrait: row.extrait,
    paroisseId: row.paroisse_id,
    categorie: row.categorie,
    photoUrl,
    lienExterne: row.lien_externe,
    publishedAt: row.published_at,
    updatedAt: row.updated_at,
  }
}

export const getAllAnnonces = unstable_cache(
  async (paroisseId?: number | null): Promise<Annonce[]> => {
    const supabase = createAnonClient()
    let q = supabase
      .from('annonces')
      .select('*')
      .eq('statut', 'published')
      .order('published_at', { ascending: false, nullsFirst: false })
      .limit(40)
    if (paroisseId) q = q.eq('paroisse_id', paroisseId)
    const { data, error } = await q
    if (error) {
      // eslint-disable-next-line no-console
      console.error('[get-annonces] supabase error', error.message)
      return []
    }
    const rows = (data ?? []) as AnnonceRow[]
    const photoIds = rows
      .map((r) => r.photo_id)
      .filter((id): id is number => typeof id === 'number')
    const photoMap = new Map<number, string>()
    if (photoIds.length > 0) {
      const { data: medias } = await supabase.from('medias').select('id,url').in('id', photoIds)
      ;(medias ?? []).forEach((m) => {
        const row = m as { id: number; url: string | null }
        if (row.url) photoMap.set(row.id, row.url)
      })
    }
    return rows.map((r) => mapAnnonce(r, r.photo_id ? (photoMap.get(r.photo_id) ?? null) : null))
  },
  ['annonces-all'],
  { tags: ['annonces'], revalidate: 600 },
)

export const getAnnonceBySlug = unstable_cache(
  async (slug: string): Promise<Annonce | null> => {
    const supabase = createAnonClient()
    const { data, error } = await supabase
      .from('annonces')
      .select('*')
      .eq('slug', slug)
      .eq('statut', 'published')
      .limit(1)
      .maybeSingle()
    if (error) {
      // eslint-disable-next-line no-console
      console.error('[get-annonce-by-slug] supabase error', error.message)
      return null
    }
    if (!data) return null
    const row = data as AnnonceRow
    let photoUrl: string | null = null
    if (row.photo_id) {
      const { data: media } = await supabase
        .from('medias')
        .select('url')
        .eq('id', row.photo_id)
        .maybeSingle()
      photoUrl = (media as { url?: string | null } | null)?.url ?? null
    }
    return mapAnnonce(row, photoUrl)
  },
  ['annonce-by-slug'],
  { tags: ['annonces'], revalidate: 600 },
)
