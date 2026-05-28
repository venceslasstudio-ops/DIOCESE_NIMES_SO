import { unstable_cache } from 'next/cache'
import { createAnonClient } from '../supabase/server'
import type { ParoisseRow, Paroisse } from '../supabase/types'
import { mapParoisse } from './_mappers'

/**
 * Liste de toutes les paroisses, triées par `ordre_affichage`.
 * Lecture publique directe via Supabase (anon key, sans cookie).
 * Caché 1h via `unstable_cache`.
 */
export const getAllParoisses = unstable_cache(
  async (): Promise<Paroisse[]> => {
    const supabase = createAnonClient()
    const { data, error } = await supabase
      .from('paroisses')
      .select('*')
      .order('ordre_affichage', { ascending: true, nullsFirst: false })
      .limit(50)
    if (error) {
      // eslint-disable-next-line no-console
      console.error('[get-paroisses] supabase error', error.message)
      return []
    }
    return (data ?? []).map((r) => mapParoisse(r as ParoisseRow))
  },
  ['paroisses-all'],
  { tags: ['paroisses'], revalidate: 3600 },
)

export const getParoisseBySlug = unstable_cache(
  async (slug: string): Promise<Paroisse | null> => {
    const supabase = createAnonClient()
    const { data, error } = await supabase
      .from('paroisses')
      .select('*')
      .eq('slug', slug)
      .limit(1)
      .maybeSingle()
    if (error) {
      // eslint-disable-next-line no-console
      console.error('[get-paroisse-by-slug] supabase error', error.message)
      return null
    }
    if (!data) return null
    return mapParoisse(data as ParoisseRow)
  },
  ['paroisses-by-slug'],
  { tags: ['paroisses'], revalidate: 3600 },
)

type Horaires = NonNullable<Paroisse['horairesEte']>

export function getCurrentHoraires(
  p: Pick<Paroisse, 'horairesActifs' | 'horairesEte' | 'horairesHiver'>,
): Horaires | null {
  return p.horairesActifs === 'ete' ? (p.horairesEte ?? null) : (p.horairesHiver ?? null)
}
