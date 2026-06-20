import { notFound } from 'next/navigation'

export const dynamic = 'force-dynamic'

/**
 * Catch-all route under (frontend) — triggers notFound() so the closest
 * `(frontend)/not-found.tsx` is rendered for any URL that does not match a
 * registered route. Without this, Next.js shows its default 404 page because
 * there is no root `app/layout.tsx` (each route group provides its own
 * html/body).
 *
 * Audit M8 : pour que la réponse porte un VRAI statut HTTP 404 (et pas un
 * soft-404 200), aucun `loading.tsx` ne doit exister au-dessus de ce segment —
 * une Suspense boundary ferait flusher le shell en 200 avant le notFound()
 * (un notFound() dans generateMetadata n'y change rien : streaming metadata
 * depuis Next 15.2). Le skeleton générique vit désormais dans des route groups
 * scopés, cf. `_shared/page-skeleton.tsx`.
 */
export default function FrontendCatchAll() {
  notFound()
}
