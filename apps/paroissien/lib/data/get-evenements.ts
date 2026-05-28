import { unstable_cache } from 'next/cache'
import { createAnonClient } from '../supabase/server'
import type { EvenementRow, Evenement } from '../supabase/types'

interface EvenementsRelsRow {
  parent_id: number
  paroisses_id: number | null
  path: string | null
}

function mapEvenement(row: EvenementRow, paroisseIds: number[]): Evenement {
  return {
    id: row.id,
    titre: row.titre,
    slug: row.slug,
    description: row.description,
    dateDebut: row.date_debut,
    dateFin: row.date_fin,
    lieu: row.lieu,
    categorie: row.categorie,
    categorieSpeciale: row.categorie_speciale,
    paroisseIds,
  }
}

/**
 * Récupère les événements publiés dans une fenêtre temporelle.
 * `from` et `to` au format ISO. Caché 5 min (calendrier change peu).
 */
export const getEvenementsRange = unstable_cache(
  async (fromIso: string, toIso: string): Promise<Evenement[]> => {
    const supabase = createAnonClient()
    const { data: rawRows, error } = await supabase
      .from('evenements')
      .select('*')
      .eq('statut', 'published')
      .gte('date_debut', fromIso)
      .lte('date_debut', toIso)
      .order('date_debut', { ascending: true })
      .limit(200)
    if (error) {
      // eslint-disable-next-line no-console
      console.error('[get-evenements-range] supabase error', error.message)
      return []
    }
    const rows = (rawRows ?? []) as EvenementRow[]
    if (rows.length === 0) return []

    // Charge les rels paroisses pour ces événements.
    const ids = rows.map((r) => r.id)
    const { data: rels } = await supabase
      .from('evenements_rels')
      .select('parent_id,paroisses_id,path')
      .in('parent_id', ids)
      .eq('path', 'paroisses')

    const relsMap = new Map<number, number[]>()
    ;((rels ?? []) as EvenementsRelsRow[]).forEach((r) => {
      if (r.paroisses_id == null) return
      const list = relsMap.get(r.parent_id) ?? []
      list.push(r.paroisses_id)
      relsMap.set(r.parent_id, list)
    })
    return rows.map((r) => mapEvenement(r, relsMap.get(r.id) ?? []))
  },
  ['evenements-range'],
  { tags: ['evenements'], revalidate: 300 },
)
