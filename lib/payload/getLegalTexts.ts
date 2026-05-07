import { unstable_cache } from 'next/cache'
import { getPayload } from 'payload'
import type { LegalText } from '../../payload-types'

import config from '../../payload.config'

export const getLegalTexts = unstable_cache(
  async (): Promise<LegalText> => {
    const payload = await getPayload({ config })
    return payload.findGlobal({ slug: 'legal-texts', depth: 2 })
  },
  ['legal-texts'],
  { tags: ['legal-texts'] },
)
