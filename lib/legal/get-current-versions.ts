import { unstable_cache } from 'next/cache'
import { getPayload } from 'payload'

import config from '../../payload.config'

export interface LegalVersions {
  cgu: string | null
  confidentialite: string | null
  mentionsLegales: string | null
}

interface LegalDoc {
  version?: string | null
}

export const getCurrentLegalVersions = unstable_cache(
  async (): Promise<LegalVersions> => {
    const payload = await getPayload({ config })
    const fetchGlobal = async (slug: string): Promise<LegalDoc | null> => {
      try {
        const res: unknown = await payload.findGlobal({
          // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Payload v3 slug type does not include dynamic legal globals
          slug: slug as any,
        })
        return res as LegalDoc
      } catch {
        return null
      }
    }
    const [cgu, conf, ml] = await Promise.all([
      fetchGlobal('cgu'),
      fetchGlobal('confidentialite'),
      fetchGlobal('mentions-legales'),
    ])
    return {
      cgu: cgu?.version ?? null,
      confidentialite: conf?.version ?? null,
      mentionsLegales: ml?.version ?? null,
    }
  },
  ['legal-versions'],
  {
    tags: ['legal:cgu', 'legal:confidentialite', 'legal:mentions-legales', 'legal-texts'],
    revalidate: 60,
  },
)
