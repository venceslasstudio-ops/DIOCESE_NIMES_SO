import { unstable_cache } from 'next/cache'
import type { Setting } from '../../payload-types'
import { getPayload } from './getPayloadHMR'

export const getSetting = unstable_cache(
  async (): Promise<Setting> => {
    const payload = await getPayload()
    return payload.findGlobal({ slug: 'settings', depth: 1 })
  },
  ['settings'],
  { tags: ['settings'], revalidate: 3600 },
)
