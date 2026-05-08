import { unstable_cache } from 'next/cache'
import type { Branding } from '../../payload-types'
import { getPayload } from './getPayloadHMR'

export const getBranding = unstable_cache(
  async (): Promise<Branding> => {
    const payload = await getPayload()
    return payload.findGlobal({ slug: 'branding', depth: 2 })
  },
  ['branding'],
  { tags: ['branding'] },
)
