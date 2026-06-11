import { redirect } from 'next/navigation'

export const dynamic = 'force-dynamic'

/** /c/notifications est renommé /c/alertes (refonte contributeur 2026-06, B0). */
export default function NotificationsPage() {
  redirect('/c/alertes')
}
