import type { GlobalAfterChangeHook } from 'payload'
import { revalidatePath, revalidateTag } from 'next/cache'

import { logger } from '../lib/logger'

const PATH_MAP: Record<string, string> = {
  cgu: '/cgu',
  confidentialite: '/politique-de-confidentialite',
  'mentions-legales': '/mentions-legales',
}

/**
 * afterChange hook : revalide les pages Next.js liées au global légal.
 */
export const revalidateLegalPaths = (slug: string): GlobalAfterChangeHook => {
  return () => {
    const path = PATH_MAP[slug]
    if (!path) return

    try {
      revalidateTag(`legal:${slug}`)
      revalidateTag('legal-texts')
      revalidatePath(path, 'page')
      logger.info({ op: 'legal.revalidate', slug, path }, 'legal.revalidate')
    } catch (err) {
      logger.warn(
        { op: 'legal.revalidate-failed', slug, path, err: String(err) },
        'legal.revalidate-failed',
      )
    }
  }
}
