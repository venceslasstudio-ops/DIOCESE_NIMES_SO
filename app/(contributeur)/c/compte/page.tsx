import { redirect } from 'next/navigation'

export const dynamic = 'force-dynamic'

/** /c/compte est rehomé dans /c/profil (refonte contributeur 2026-06). */
export default function ComptePage() {
  redirect('/c/profil')
}
