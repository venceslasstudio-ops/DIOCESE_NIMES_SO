import { unstable_cache } from 'next/cache'
import { getPayload } from 'payload'
import type { Setting } from '../../payload-types'

import config from '../../payload.config'

export const getSetting = unstable_cache(
  async (): Promise<Setting> => {
    const payload = await getPayload({ config })
    return payload.findGlobal({ slug: 'settings', depth: 2 })
  },
  ['settings'],
  { tags: ['settings'] },
)
