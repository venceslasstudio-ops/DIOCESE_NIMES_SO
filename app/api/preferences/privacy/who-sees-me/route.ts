import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'

import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { normalizePrivacyPrefs } from '@/lib/privacy/privacy-schema'
import { logger } from '@/lib/logger'

export const dynamic = 'force-dynamic'

const CACHE_SECONDS = 300 // 5 min

function roundToFive(n: number): number {
  return Math.round(n / 5) * 5
}

/**
 * GET /api/preferences/privacy/who-sees-me
 * Retourne une estimation du nombre d'utilisateurs pouvant voir le profil.
 */
export async function GET() {
  const user = await getCurrentUser()
  if (!user) {
    return NextResponse.json(
      { error: 'Non autorisé' },
      { status: 401, headers: { 'Cache-Control': 'private, no-store' } },
    )
  }

  try {
    const prefs = normalizePrivacyPrefs(user.privacyPrefs)
    const visibility = prefs.profileVisibility

    const payload = await getPayload({ config })

    let estimatedCount = 0

    if (visibility === 'public') {
      estimatedCount = -1 // indéterminé / grand public
    } else if (visibility === 'private') {
      estimatedCount = 0
    } else if (visibility === 'paroisse') {
      const paroisseId = typeof user.paroisse === 'number' ? user.paroisse : null
      if (paroisseId) {
        const { totalDocs } = await payload.count({
          collection: 'utilisateurs',
          where: {
            and: [
              { paroisse: { equals: paroisseId } },
              { verifie: { equals: true } },
              { id: { not_equals: user.id } },
            ],
          },
          overrideAccess: true,
        })
        estimatedCount = roundToFive(totalDocs)
      }
    } else {
      // visibility === 'verifies'
      const { totalDocs } = await payload.count({
        collection: 'utilisateurs',
        where: {
          and: [{ verifie: { equals: true } }, { id: { not_equals: user.id } }],
        },
        overrideAccess: true,
      })
      estimatedCount = roundToFive(totalDocs)
    }

    const result = {
      visibleTo: visibility,
      estimatedCount,
    }

    return NextResponse.json(result, {
      headers: {
        'Cache-Control': `private, max-age=${String(CACHE_SECONDS)}`,
      },
    })
  } catch (err) {
    logger.error(
      {
        op: 'privacy.who-sees-me',
        userId: user.id,
        err: err instanceof Error ? err.message : String(err),
      },
      'privacy.who-sees-me: erreur',
    )
    return NextResponse.json(
      { error: 'Erreur interne' },
      { status: 500, headers: { 'Cache-Control': 'private, no-store' } },
    )
  }
}
