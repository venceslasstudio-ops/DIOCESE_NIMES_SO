import { unstable_cache } from 'next/cache'
import { getPayload } from 'payload'

import config from '../../payload.config'

export function getLegalGlobal(slug: string): Promise<unknown> {
  return unstable_cache(
    async (): Promise<unknown> => {
      const payload = await getPayload({ config })
      const res: unknown = await payload.findGlobal({
        // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Payload v3 slug type does not include dynamic legal globals
        slug: slug as any,
      })
      return res
    },
    [`legal:${slug}`],
    { tags: [`legal:${slug}`, 'legal-texts'], revalidate: 3600 },
  )()
}
