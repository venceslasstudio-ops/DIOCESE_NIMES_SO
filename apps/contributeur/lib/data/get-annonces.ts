import 'server-only'
import { unstable_cache } from 'next/cache'
import { createServerClient } from '@/lib/supabase/server'
import type { AnnonceRow, LexicalRoot, UiStatut } from '@/lib/supabase/types'
import type { RoleId } from '@/lib/constants/roles'
import { PARISHES, type ParishSlug } from '@/lib/constants/parishes'
import { getParoisseIndex } from './get-paroisses'

export type AnnonceListItem = {
  id: number
  slug: string | null
  titre: string
  extrait: string
  statut: UiStatut
  paroisseSlug: ParishSlug | null
  paroisseNom: string
  paroisseCouleur: string
  publishedAt: string | null
  updatedAt: string
  auteurId: number | null
  auteurNom: string
  categorie: string | null
  photoUrl: string | null
}

export type AnnonceDetail = AnnonceListItem & {
  contenu: LexicalRoot | null
  lienExterne: string | null
  dateExpiration: string | null
}

interface QueryOpts {
  role: RoleId
  paroisseIds?: number[]
  statut?: 'toutes' | UiStatut
  auteurId?: number | null
  limit?: number
}

/** Dérive le statut UI : `review` → `pending`, sinon idem. */
function deriveUiStatut(row: AnnonceRow): UiStatut {
  const dbStatut = row.statut ?? 'draft'
  if (dbStatut === 'review') return 'pending'
  // `scheduled` n'existe pas en DB (Phase 3b) — on l'infère via published_at > now si statut=published mais publishedAt futur
  if (dbStatut === 'published' && row.published_at) {
    const t = new Date(row.published_at).getTime()
    if (!Number.isNaN(t) && t > Date.now()) return 'scheduled'
  }
  if (dbStatut === 'draft' || dbStatut === 'published' || dbStatut === 'archived') {
    return dbStatut
  }
  return 'draft'
}

async function fetchAnnonces(opts: QueryOpts): Promise<AnnonceListItem[]> {
  const supabase = await createServerClient()
  let q = supabase
    .from('annonces')
    .select(
      'id, titre, slug, extrait, paroisse_id, categorie, statut, photo_id, lien_externe, date_expiration, auteur_id, published_at, updated_at, created_at',
    )
    .order('updated_at', { ascending: false })
    .limit(opts.limit ?? 50)

  // Filtre paroisse selon rôle
  if (
    opts.role !== 'pretre' &&
    opts.role !== 'super' &&
    opts.paroisseIds &&
    opts.paroisseIds.length > 0
  ) {
    q = q.in('paroisse_id', opts.paroisseIds)
  }
  if (opts.auteurId != null) q = q.eq('auteur_id', opts.auteurId)
  if (opts.statut && opts.statut !== 'toutes') {
    // map UI → DB
    const dbStatut =
      opts.statut === 'pending' ? 'review' : opts.statut === 'scheduled' ? 'published' : opts.statut
    q = q.eq('statut', dbStatut)
  }

  const { data, error } = await q
  if (error) {
    // eslint-disable-next-line no-console
    console.error('[contrib/get-annonces] supabase error', error.message)
    return []
  }

  const rows = (data ?? []) as AnnonceRow[]
  if (rows.length === 0) return []

  const [paroissesIdx, photoMap, authorMap] = await Promise.all([
    getParoisseIndex(),
    fetchPhotos(rows.map((r) => r.photo_id).filter((id): id is number => typeof id === 'number')),
    fetchAuthors(rows.map((r) => r.auteur_id).filter((id): id is number => typeof id === 'number')),
  ])

  return rows.map((row) => {
    const par = row.paroisse_id ? paroissesIdx.get(row.paroisse_id) : null
    return {
      id: row.id,
      slug: row.slug,
      titre: row.titre,
      extrait: row.extrait ?? '',
      statut: deriveUiStatut(row),
      paroisseSlug: par?.slug ?? null,
      paroisseNom: par?.nom ?? '—',
      paroisseCouleur: par?.couleur ?? (par ? PARISHES[par.slug].couleur : 'var(--c-primary)'),
      publishedAt: row.published_at,
      updatedAt: row.updated_at,
      auteurId: row.auteur_id,
      auteurNom: row.auteur_id ? (authorMap.get(row.auteur_id) ?? 'Inconnu') : 'Système',
      categorie: row.categorie,
      photoUrl: row.photo_id ? (photoMap.get(row.photo_id) ?? null) : null,
    }
  })
}

async function fetchPhotos(ids: number[]): Promise<Map<number, string>> {
  if (ids.length === 0) return new Map()
  const supabase = await createServerClient()
  const { data } = await supabase.from('medias').select('id, url').in('id', ids)
  const map = new Map<number, string>()
  ;(data ?? []).forEach((m) => {
    const row = m as { id: number; url: string | null }
    if (row.url) map.set(row.id, row.url)
  })
  return map
}

async function fetchAuthors(ids: number[]): Promise<Map<number, string>> {
  if (ids.length === 0) return new Map()
  const supabase = await createServerClient()
  const { data } = await supabase.from('utilisateurs').select('id, nom').in('id', ids)
  const map = new Map<number, string>()
  ;(data ?? []).forEach((u) => {
    const row = u as { id: number; nom: string | null }
    if (row.nom) map.set(row.id, row.nom)
  })
  return map
}

export async function getAnnoncesForRole(opts: QueryOpts): Promise<AnnonceListItem[]> {
  return unstable_cache(
    async () => fetchAnnonces(opts),
    [
      'contrib-annonces',
      opts.role,
      String(opts.paroisseIds?.sort().join(',') ?? ''),
      String(opts.statut ?? 'toutes'),
      String(opts.auteurId ?? 'all'),
      String(opts.limit ?? 50),
    ],
    { revalidate: 60, tags: ['annonces'] },
  )()
}

/**
 * Comptes par statut pour les chips + topbar. Filtre par rôle/paroisses.
 */
export async function getAnnoncesCounts(opts: { role: RoleId; paroisseIds?: number[] }): Promise<{
  total: number
  pending: number
  draft: number
  scheduled: number
  archived: number
}> {
  return unstable_cache(
    async () => {
      const supabase = await createServerClient()
      let q = supabase.from('annonces').select('statut, published_at', { count: 'exact' })
      if (
        opts.role !== 'pretre' &&
        opts.role !== 'super' &&
        opts.paroisseIds &&
        opts.paroisseIds.length > 0
      ) {
        q = q.in('paroisse_id', opts.paroisseIds)
      }
      const { data, error } = await q
      if (error) {
        // eslint-disable-next-line no-console
        console.error('[contrib/get-annonces-counts] error', error.message)
        return { total: 0, pending: 0, draft: 0, scheduled: 0, archived: 0 }
      }
      const rows = (data ?? []) as { statut: string | null; published_at: string | null }[]
      const now = Date.now()
      let pending = 0
      let draft = 0
      let scheduled = 0
      let archived = 0
      for (const r of rows) {
        if (r.statut === 'review') pending++
        else if (r.statut === 'draft') draft++
        else if (r.statut === 'archived') archived++
        else if (
          r.statut === 'published' &&
          r.published_at &&
          new Date(r.published_at).getTime() > now
        ) {
          scheduled++
        }
      }
      return { total: rows.length, pending, draft, scheduled, archived }
    },
    ['contrib-annonces-counts', opts.role, String(opts.paroisseIds?.sort().join(',') ?? '')],
    { revalidate: 30, tags: ['annonces'] },
  )()
}

export async function getAnnonceById(id: number): Promise<AnnonceDetail | null> {
  return unstable_cache(
    async () => {
      const supabase = await createServerClient()
      const { data, error } = await supabase.from('annonces').select('*').eq('id', id).maybeSingle()
      if (error || !data) {
        if (error) console.error('[contrib/get-annonce-by-id] error', error.message)
        return null
      }
      const row = data as AnnonceRow
      const [paroissesIdx, photoMap, authorMap] = await Promise.all([
        getParoisseIndex(),
        row.photo_id ? fetchPhotos([row.photo_id]) : Promise.resolve(new Map<number, string>()),
        row.auteur_id ? fetchAuthors([row.auteur_id]) : Promise.resolve(new Map<number, string>()),
      ])
      const par = row.paroisse_id ? paroissesIdx.get(row.paroisse_id) : null
      return {
        id: row.id,
        slug: row.slug,
        titre: row.titre,
        extrait: row.extrait ?? '',
        statut: deriveUiStatut(row),
        paroisseSlug: par?.slug ?? null,
        paroisseNom: par?.nom ?? '—',
        paroisseCouleur: par?.couleur ?? (par ? PARISHES[par.slug].couleur : 'var(--c-primary)'),
        publishedAt: row.published_at,
        updatedAt: row.updated_at,
        auteurId: row.auteur_id,
        auteurNom: row.auteur_id ? (authorMap.get(row.auteur_id) ?? 'Inconnu') : 'Système',
        categorie: row.categorie,
        photoUrl: row.photo_id ? (photoMap.get(row.photo_id) ?? null) : null,
        contenu: row.contenu,
        lienExterne: row.lien_externe,
        dateExpiration: row.date_expiration,
      }
    },
    ['contrib-annonce-by-id', String(id)],
    { revalidate: 30, tags: ['annonces', `annonce:${String(id)}`] },
  )()
}
