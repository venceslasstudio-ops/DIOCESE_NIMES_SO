import manifest from '../manifest-data'

// La convention manifest.ts de Next ne fonctionne qu'à la racine de app/ —
// pour un second manifest (PWA contributeur scoped /c), il faut un route
// handler explicite.
export const dynamic = 'force-dynamic'

export function GET(): Response {
  return Response.json(manifest(), {
    headers: { 'Content-Type': 'application/manifest+json' },
  })
}
