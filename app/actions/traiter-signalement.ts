'use server'

import { z } from 'zod'
import { revalidatePath } from 'next/cache'

import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { createServerClient } from '@/lib/supabase/server'
import { logger } from '@/lib/logger'

const InputSchema = z.object({
  action: z.enum(['supprimer', 'ignorer']),
  messageId: z.uuid(),
})

export async function traiterSignalement(
  rawInput: unknown,
): Promise<{ success: true } | { success: false; error: string }> {
  const user = await getCurrentUser()
  if (!user) return { success: false, error: 'Non authentifié.' }

  const allowedRoles = ['moderateur', 'pretre', 'super-admin']
  const userRole = typeof user.role === 'string' ? user.role : ''
  if (!allowedRoles.includes(userRole)) {
    return { success: false, error: 'Accès non autorisé.' }
  }

  const parsed = InputSchema.safeParse(rawInput)
  if (!parsed.success) return { success: false, error: 'Données invalides.' }

  const { action, messageId } = parsed.data

  const supabase = await createServerClient()

  let updateError: Error | null = null

  if (action === 'supprimer') {
    const { error } = await supabase
      .from('messages')
      .update({ deleted_at: new Date().toISOString(), flagge: false })
      .eq('id', messageId)
    updateError = error ? new Error(error.message) : null
  } else {
    const { error } = await supabase
      .from('messages')
      .update({ flagge: false, nb_signalements: 0 })
      .eq('id', messageId)
    updateError = error ? new Error(error.message) : null
  }

  if (updateError) {
    logger.error({ op: 'moderation.traitement', action, messageId, error: updateError.message })
    return { success: false, error: 'Impossible de traiter ce signalement.' }
  }

  logger.info({
    op: 'moderation.traitement',
    action,
    messageId,
    moderateurHash: user.supabase_uid.slice(0, 8),
  })

  revalidatePath('/admin/moderation-messagerie')

  return { success: true }
}
