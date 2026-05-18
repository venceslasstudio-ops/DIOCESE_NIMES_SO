import { NextResponse } from 'next/server'
import { z } from 'zod'
import { getNextMass } from '../../../../lib/horaires/get-next-mass'
import { VALID_PAROISSES } from '../../../../lib/feed/params'

export const dynamic = 'force-dynamic'

const QuerySchema = z.object({
  paroisse: z.enum(VALID_PAROISSES).optional().default('toutes'),
})

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const rawParoisse = searchParams.get('paroisse') ?? 'toutes'

  const parsed = QuerySchema.safeParse({ paroisse: rawParoisse })
  if (!parsed.success) {
    return NextResponse.json({ error: 'Slug de paroisse invalide' }, { status: 422 })
  }

  const paroisseSlug = parsed.data.paroisse

  try {
    const result = await getNextMass({ paroisseSlug })
    return NextResponse.json(result, {
      headers: {
        'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
      },
    })
  } catch (err) {
    return NextResponse.json(
      { error: 'Erreur interne', detail: err instanceof Error ? err.message : String(err) },
      { status: 500 },
    )
  }
}
