import { unstable_cache } from 'next/cache'
import { getPayload } from 'payload'

import config from '../../payload.config'

export interface LegalTextsShape {
  id: number
  mentionsLegales?: Record<string, unknown>
  mentionsLegalesVersion?: string | null
  cgu?: Record<string, unknown>
  cguVersion?: string | null
  confidentialite?: Record<string, unknown>
  confidentialiteVersion?: string | null
  requireReacceptance?: boolean | null
}

interface LegalDoc {
  contenu?: Record<string, unknown>
  version?: string | null
}

export const getLegalTexts = unstable_cache(
  async (): Promise<LegalTextsShape> => {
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
    const [ml, cgu, conf] = await Promise.all([
      fetchGlobal('mentions-legales'),
      fetchGlobal('cgu'),
      fetchGlobal('confidentialite'),
    ])

    return {
      id: 1,
      mentionsLegales: ml?.contenu,
      mentionsLegalesVersion: ml?.version ?? null,
      cgu: cgu?.contenu,
      cguVersion: cgu?.version ?? null,
      confidentialite: conf?.contenu,
      confidentialiteVersion: conf?.version ?? null,
      requireReacceptance: false,
    }
  },
  ['legal-texts'],
  { tags: ['legal-texts', 'legal:cgu', 'legal:confidentialite', 'legal:mentions-legales'] },
)
