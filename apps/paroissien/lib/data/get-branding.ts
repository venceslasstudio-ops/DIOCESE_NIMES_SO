import { unstable_cache } from 'next/cache'
import { createAnonClient } from '../supabase/server'
import type { BrandingRow, Branding } from '../supabase/types'
import { mapBranding } from './_mappers'

/**
 * Lecture du global `branding` (table `branding`, 1 seule ligne).
 * Caché 1h.
 */
export const getBranding = unstable_cache(
  async (): Promise<Branding> => {
    const supabase = createAnonClient()
    const { data, error } = await supabase.from('branding').select('*').limit(1).maybeSingle()
    if (error) {
      // eslint-disable-next-line no-console
      console.error('[get-branding] supabase error', error.message)
      return mapBranding(null)
    }
    return mapBranding((data ?? null) as BrandingRow | null)
  },
  ['branding'],
  { tags: ['branding'], revalidate: 3600 },
)
