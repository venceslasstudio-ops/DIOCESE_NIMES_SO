import { redirect } from 'next/navigation'

export const dynamic = 'force-dynamic'

// Refonte contributeur 2026-06 : la création passe par le composer unifié.
export default function EvenementCreateRedirect() {
  redirect('/c/publier?type=evenement')
}
