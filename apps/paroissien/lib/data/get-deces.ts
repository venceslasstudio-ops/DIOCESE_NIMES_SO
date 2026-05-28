import { unstable_cache } from 'next/cache'
import { createAnonClient } from '../supabase/server'
import type { VieParoisseRow, DecesEntry } from '../supabase/types'

function mapDeces(row: VieParoisseRow): DecesEntry {
  return {
    id: row.id,
    slug: row.slug,
    nomPrincipal: row.nom_principal,
    dateEvenement: row.date_evenement,
    paroisseId: row.paroisse_id,
    description: row.description,
  }
}

/**
 * Liste des décès publiés et autorisés à la publication (consentement).
 * Pas de mariages/baptêmes ici : Phase 3a — public seulement pour le rite funéraire.
 */
export const getAllDeces = unstable_cache(
  async (paroisseId?: number | null): Promise<DecesEntry[]> => {
    const supabase = createAnonClient()
    let q = supabase
      .from('vie_paroisse')
      .select('*')
      .eq('type', 'deces')
      .eq('statut', 'published')
      .eq('consentement_publication', true)
      .order('date_evenement', { ascending: false })
      .limit(50)
    if (paroisseId) q = q.eq('paroisse_id', paroisseId)
    const { data, error } = await q
    if (error) {
      // eslint-disable-next-line no-console
      console.error('[get-deces] supabase error', error.message)
      return []
    }
    return ((data ?? []) as VieParoisseRow[]).map(mapDeces)
  },
  ['deces-all'],
  { tags: ['vie-paroisse'], revalidate: 1800 },
)
