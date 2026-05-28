import 'server-only'
import { unstable_cache } from 'next/cache'
import { createServerClient } from '@/lib/supabase/server'
import type { ParoisseRow } from '@/lib/supabase/types'
import { PARISHES, type ParishSlug } from '@/lib/constants/parishes'

/**
 * Mapping DB `paroisses.slug` → UI `ParishSlug`. La DB utilise le slug
 * complet ("notre-dame-des-enfants"), l'UI utilise un slug court ("nde").
 */
const DB_SLUG_TO_UI: Record<string, ParishSlug> = {
  bethleem: 'bethleem',
  'notre-dame-des-enfants': 'nde',
  caissargues: 'caissargues',
  'saint-pierre': 'stpierre',
  'saint-cesaire': 'stcesaire',
}

export type ParoisseLite = {
  id: number
  slug: ParishSlug
  dbSlug: string
  nom: string
  nomCourt: string
  couleur: string
}

function mapParoisseLite(row: ParoisseRow): ParoisseLite | null {
  const uiSlug = DB_SLUG_TO_UI[row.slug]
  if (!uiSlug) return null
  return {
    id: row.id,
    slug: uiSlug,
    dbSlug: row.slug,
    nom: row.nom,
    nomCourt: row.nom_court ?? row.nom,
    couleur: row.couleur ?? PARISHES[uiSlug].couleur,
  }
}

/**
 * Liste des 5 paroisses, mappées avec le slug UI court.
 * Caché 1h (les paroisses changent rarement).
 */
export const getAllParoisses = unstable_cache(
  async (): Promise<ParoisseLite[]> => {
    const supabase = await createServerClient()
    const { data, error } = await supabase
      .from('paroisses')
      .select('id, nom, nom_court, slug, couleur')
      .order('ordre_affichage', { ascending: true, nullsFirst: false })
      .limit(20)
    if (error) {
      // eslint-disable-next-line no-console
      console.error('[get-paroisses] supabase error', error.message)
      return []
    }
    return ((data ?? []) as ParoisseRow[])
      .map(mapParoisseLite)
      .filter((p): p is ParoisseLite => p !== null)
  },
  ['contrib-paroisses-all'],
  { revalidate: 3600, tags: ['paroisses'] },
)

/**
 * Index utilitaire {id → ParoisseLite}. Memoize-by-cache via unstable_cache.
 */
export async function getParoisseIndex(): Promise<Map<number, ParoisseLite>> {
  const list = await getAllParoisses()
  return new Map(list.map((p) => [p.id, p]))
}

/** Récupère la liste des ids de paroisses pour un user contributeur. */
export async function getContribParoisseIds(supabaseUid: string | null): Promise<number[]> {
  if (!supabaseUid) return []
  const supabase = await createServerClient()
  const { data: user } = await supabase
    .from('utilisateurs')
    .select('id')
    .eq('supabase_uid', supabaseUid)
    .maybeSingle()
  if (!user) return []
  const uid = (user as { id: number }).id
  // M2M : `utilisateurs_rels` { parent_id, paroisses_id, path }
  const { data: rels } = await supabase
    .from('utilisateurs_rels')
    .select('paroisses_id, path')
    .eq('parent_id', uid)
    .eq('path', 'paroissesContrib')
  return ((rels ?? []) as { paroisses_id: number | null }[])
    .map((r) => r.paroisses_id)
    .filter((id): id is number => typeof id === 'number')
}
