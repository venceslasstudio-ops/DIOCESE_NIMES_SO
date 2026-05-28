import 'server-only'
import { unstable_cache } from 'next/cache'
import { createServerClient } from '@/lib/supabase/server'
import type { MissionRow } from '@/lib/supabase/types'
import type { ParishSlug } from '@/lib/constants/parishes'
import { getParoisseIndex } from './get-paroisses'

export type MissionListItem = {
  id: number
  slug: string | null
  titre: string
  paroisseSlug: ParishSlug | null
  paroisseNom: string
  paroisseCouleur: string
  categorie: string | null
  urgence: 'normale' | 'urgente'
  statut: 'ouverte' | 'pourvue' | 'annulee' | 'terminee'
  dateDebut: string | null
  dateFin: string | null
  nbVolontairesMin: number
  nbVolontairesMax: number | null
  nbVolontairesActuel: number
  contactNom: string | null
  isFull: boolean
  isUrgent: boolean
}

export async function getMissions(opts: {
  paroisseIds?: number[]
  statut?: MissionListItem['statut'] | 'toutes'
  limit?: number
}): Promise<MissionListItem[]> {
  return unstable_cache(
    async () => {
      const supabase = await createServerClient()
      let q = supabase
        .from('missions')
        .select('*')
        .order('urgence', { ascending: false }) // urgente d'abord
        .order('updated_at', { ascending: false })
        .limit(opts.limit ?? 50)
      if (opts.paroisseIds && opts.paroisseIds.length > 0) q = q.in('paroisse_id', opts.paroisseIds)
      if (opts.statut && opts.statut !== 'toutes') q = q.eq('statut', opts.statut)
      const { data, error } = await q
      if (error) {
        // eslint-disable-next-line no-console
        console.error('[contrib/get-missions] error', error.message)
        return []
      }
      const rows = (data ?? []) as MissionRow[]
      if (rows.length === 0) return []
      const paroissesIdx = await getParoisseIndex()
      // Comptes volontaires via missions_rels (path=volontaires)
      const volByMission = new Map<number, number>()
      const { data: rels } = await supabase
        .from('missions_rels')
        .select('parent_id, path, utilisateurs_id')
        .in(
          'parent_id',
          rows.map((r) => r.id),
        )
        .eq('path', 'volontaires')
      ;((rels ?? []) as { parent_id: number; utilisateurs_id: number | null }[]).forEach((r) => {
        if (r.utilisateurs_id == null) return
        volByMission.set(r.parent_id, (volByMission.get(r.parent_id) ?? 0) + 1)
      })
      return rows.map((row) => {
        const par = row.paroisse_id ? paroissesIdx.get(row.paroisse_id) : null
        const nbMin = row.nb_volontaires_min ?? 1
        const nbCur = volByMission.get(row.id) ?? 0
        const isFull =
          row.statut === 'pourvue' ||
          (row.nb_volontaires_max != null && nbCur >= row.nb_volontaires_max)
        return {
          id: row.id,
          slug: row.slug,
          titre: row.titre,
          paroisseSlug: par?.slug ?? null,
          paroisseNom: par?.nom ?? '—',
          paroisseCouleur: par?.couleur ?? 'var(--c-primary)',
          categorie: row.categoriemission,
          urgence: row.urgence ?? 'normale',
          statut: row.statut ?? 'ouverte',
          dateDebut: row.date_debut,
          dateFin: row.date_fin,
          nbVolontairesMin: nbMin,
          nbVolontairesMax: row.nb_volontaires_max,
          nbVolontairesActuel: nbCur,
          contactNom: row.contact_nom,
          isFull,
          isUrgent: row.urgence === 'urgente',
        }
      })
    },
    [
      'contrib-missions',
      String(opts.paroisseIds?.sort().join(',') ?? ''),
      String(opts.statut ?? 'toutes'),
      String(opts.limit ?? 50),
    ],
    { revalidate: 60, tags: ['missions'] },
  )()
}

export type Volontaire = {
  missionId: number
  utilisateurId: number
  nom: string
  email: string | null
  photoUrl: string | null
  paroisseSlug: ParishSlug | null
}

export async function getMissionVolontaires(missionId: number): Promise<Volontaire[]> {
  return unstable_cache(
    async () => {
      const supabase = await createServerClient()
      const { data: rels } = await supabase
        .from('missions_rels')
        .select('utilisateurs_id, path')
        .eq('parent_id', missionId)
        .eq('path', 'volontaires')
      const userIds = ((rels ?? []) as { utilisateurs_id: number | null }[])
        .map((r) => r.utilisateurs_id)
        .filter((id): id is number => typeof id === 'number')
      if (userIds.length === 0) return []
      const { data: users } = await supabase
        .from('utilisateurs')
        .select('id, nom, email, photo_url, paroisse_id')
        .in('id', userIds)
      const paroissesIdx = await getParoisseIndex()
      return (
        (users ?? []) as {
          id: number
          nom: string | null
          email: string | null
          photo_url: string | null
          paroisse_id: number | null
        }[]
      ).map((u) => {
        const par = u.paroisse_id ? paroissesIdx.get(u.paroisse_id) : null
        return {
          missionId,
          utilisateurId: u.id,
          nom: u.nom ?? '—',
          email: u.email,
          photoUrl: u.photo_url,
          paroisseSlug: par?.slug ?? null,
        }
      })
    },
    ['contrib-mission-volontaires', String(missionId)],
    { revalidate: 60, tags: ['missions', `mission:${String(missionId)}`] },
  )()
}
