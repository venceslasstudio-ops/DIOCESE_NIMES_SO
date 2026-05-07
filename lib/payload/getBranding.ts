import { unstable_cache } from 'next/cache'
import { getPayload } from 'payload'
import type { Branding } from '../../payload-types'

import config from '../../payload.config'

export const getBranding = unstable_cache(
  async (): Promise<Branding> => {
    const payload = await getPayload({ config })
    return payload.findGlobal({ slug: 'branding', depth: 2 })
  },
  ['branding'],
  { tags: ['branding'] },
)
