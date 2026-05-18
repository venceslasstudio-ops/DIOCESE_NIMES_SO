import { NextResponse } from 'next/server'
import { SAINTS_CATALOG } from '@/lib/avatars/saints-catalog'
import { searchSaints } from '@/lib/avatars/search'
import type { ParoisseSlug } from '@/lib/avatars/types'

export const dynamic = 'force-dynamic'

const PAROISSE_SLUGS: readonly ParoisseSlug[] = [
  'bethleem',
  'notre-dame-des-enfants',
  'caissargues',
  'saint-pierre',
  'saint-cesaire',
]

/**
 * GET /api/avatars/saints?q=&categorie=&paroisse=
 * Catalogue public d'avatars saints (pas d'auth requise).
 * Cache immutable car le catalogue est versionné statiquement.
 */
export function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const q = searchParams.get('q') ?? ''
  const categorie = searchParams.get('categorie') ?? undefined
  const paroisse = searchParams.get('paroisse') ?? undefined

  let saints = [...SAINTS_CATALOG]

  if (categorie) {
    saints = saints.filter((s) => s.categorie === categorie)
  }

  if (paroisse && PAROISSE_SLUGS.includes(paroisse as ParoisseSlug)) {
    saints = saints.filter((s) => s.patronneParoisse.includes(paroisse as ParoisseSlug))
  }

  if (q) {
    saints = searchSaints(q, saints)
  }

  return NextResponse.json(
    { saints, total: saints.length },
    {
      headers: {
        'Cache-Control': 'public, max-age=86400, immutable',
      },
    },
  )
}
