import { unstable_cache } from 'next/cache'
import { createAnonClient } from '../supabase/server'
import type { SettingRow, SiteSettings } from '../supabase/types'
import { mapSettings } from './_mappers'

/**
 * Lecture du global `settings`. Jointure manuelle sur `paroisses` pour
 * récupérer le slug de la paroisse par défaut.
 */
export const getSetting = unstable_cache(
  async (): Promise<SiteSettings> => {
    const supabase = createAnonClient()
    const { data, error } = await supabase.from('settings').select('*').limit(1).maybeSingle()
    if (error) {
      // eslint-disable-next-line no-console
      console.error('[get-settings] supabase error', error.message)
      return mapSettings(null, null)
    }
    const row = (data ?? null) as SettingRow | null

    let defaultParishSlug: string | null = null
    if (row?.default_parish_id) {
      const { data: pp } = await supabase
        .from('paroisses')
        .select('slug')
        .eq('id', row.default_parish_id)
        .maybeSingle()
      defaultParishSlug = (pp as { slug?: string } | null)?.slug ?? null
    }

    return mapSettings(row, defaultParishSlug)
  },
  ['settings'],
  { tags: ['settings'], revalidate: 3600 },
)
