import { type NextRequest, NextResponse } from 'next/server'

import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { getPayload } from 'payload'
import config from '@payload-config'

export const dynamic = 'force-dynamic'

/**
 * GET /api/verification/me
 * Retourne l'état de vérification de l'utilisateur connecté.
 */
export async function GET(_request: NextRequest) {
  const user = await getCurrentUser()
  if (!user) {
    return NextResponse.json(
      { error: 'Non autorisé' },
      { status: 401, headers: { 'Cache-Control': 'private, max-age=30' } },
    )
  }

  if (user.verifie === true) {
    return NextResponse.json(
      { status: 'verified' as const },
      { headers: { 'Cache-Control': 'private, max-age=30' } },
    )
  }

  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'verification-requests',
    where: {
      and: [
        { user: { equals: user.id } },
        { status: { in: ['en_attente', 'en_traitement', 'refuse', 'retire'] } },
      ],
    },
    sort: '-createdAt',
    limit: 1,
    depth: 1,
    overrideAccess: true,
  })

  const request = docs[0] ?? null

  if (request) {
    return NextResponse.json(
      {
        status:
          request.status === 'en_attente' || request.status === 'en_traitement'
            ? ('pending' as const)
            : request.status === 'refuse'
              ? ('rejected' as const)
              : ('withdrawn' as const),
        request,
      },
      { headers: { 'Cache-Control': 'private, max-age=30' } },
    )
  }

  return NextResponse.json(
    { status: 'unverified' as const },
    { headers: { 'Cache-Control': 'private, max-age=30' } },
  )
}
