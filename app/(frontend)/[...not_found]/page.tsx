import { notFound } from 'next/navigation'

export const dynamic = 'force-dynamic'

/**
 * Catch-all route under (frontend) — triggers notFound() so the closest
 * `(frontend)/not-found.tsx` is rendered for any URL that does not match a
 * registered route. Without this, Next.js shows its default 404 page because
 * there is no root `app/layout.tsx` (each route group provides its own
 * html/body).
 */
export default function FrontendCatchAll() {
  notFound()
}
