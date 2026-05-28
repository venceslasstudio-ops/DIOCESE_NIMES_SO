import { unstable_cache } from 'next/cache'
import { createAnonClient } from '../supabase/server'
import type { GroupeRow, Groupe } from '../supabase/types'

function mapGroupe(row: GroupeRow): Groupe {
  return {
    id: row.id,
    nom: row.nom,
    slug: row.slug,
    description: row.description,
    paroisseId: row.paroisse_id,
    categorie: row.categorie_groupe,
    responsableNom: row.responsable_nom,
    responsableEmail: row.responsable_email,
    responsableTelephone: row.responsable_telephone,
    actif: Boolean(row.actif),
    ordrePriorite: row.ordre_priorite ?? 99,
  }
}

export const getAllGroupes = unstable_cache(
  async (paroisseId?: number | null): Promise<Groupe[]> => {
    const supabase = createAnonClient()
    let q = supabase
      .from('groupes')
      .select('*')
      .eq('statut', 'published')
      .eq('actif', true)
      .order('ordre_priorite', { ascending: true, nullsFirst: false })
      .order('nom', { ascending: true })
      .limit(100)
    if (paroisseId) q = q.eq('paroisse_id', paroisseId)
    const { data, error } = await q
    if (error) {
      // eslint-disable-next-line no-console
      console.error('[get-groupes] supabase error', error.message)
      return []
    }
    return ((data ?? []) as GroupeRow[]).map(mapGroupe)
  },
  ['groupes-all'],
  { tags: ['groupes'], revalidate: 3600 },
)
