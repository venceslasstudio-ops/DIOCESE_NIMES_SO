'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

import { recordAuditLog } from '@/lib/audit/record'
import { getCurrentUser } from '@/lib/auth/get-current-user'
import { createServerClient } from '@/lib/supabase/server'

/**
 * Marque toutes les notifications non-lues du user courant comme lues.
 * Met à jour `read=true` + `read_at=now()`.
 */
export async function markAllNotificationsReadAction(): Promise<void> {
  const user = await getCurrentUser()
  if (!user || !user.payloadId) redirect('/login')

  const supabase = await createServerClient()
  const { error, count } = await supabase
    .from('notifications')
    .update({ read: true, read_at: new Date().toISOString() }, { count: 'exact' })
    .eq('user_id', user.payloadId)
    .eq('read', false)

  if (error) {
    // eslint-disable-next-line no-console
    console.error('[contrib/markAllNotifsRead] update error', error.message)
    redirect('/notifications?error=' + encodeURIComponent('Erreur. Réessayez.'))
  }

  await recordAuditLog({
    acteurId: user.id,
    action: 'notifications.mark_all_read',
    cible: { type: 'utilisateur', id: user.payloadId },
    details: { count: count ?? 0 },
  })

  revalidatePath('/notifications')
  redirect('/notifications')
}
