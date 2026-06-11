import { redirect } from 'next/navigation'

export const dynamic = 'force-dynamic'

/** Remplacé par la bibliothèque unifiée (refonte contributeur 2026-06). */
export default function AnnoncesRedirect() {
  redirect('/c/contenu?type=annonce')
}
