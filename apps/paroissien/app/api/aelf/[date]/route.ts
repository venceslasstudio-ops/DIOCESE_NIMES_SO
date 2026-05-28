import { getLecturesDuJour } from '../../../../lib/aelf/get-lectures'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

interface RouteContext {
  params: Promise<{ date: string }>
}

export async function GET(_req: Request, context: RouteContext) {
  const { date } = await context.params
  if (!DATE_RE.test(date)) {
    return Response.json({ error: 'invalid date format, expected YYYY-MM-DD' }, { status: 400 })
  }
  const result = await getLecturesDuJour(date)
  return Response.json(result, {
    headers: {
      // 1h browser/edge, 24h SWR.
      'Cache-Control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400',
    },
  })
}
