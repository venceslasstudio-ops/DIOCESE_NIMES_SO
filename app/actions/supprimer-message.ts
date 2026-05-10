'use server'

import { z } from 'zod'

import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { createServerClient } from '@/lib/supabase/server'

const InputSchema = z.object({
  messageId: z.string(),
})

export async function supprimerMessage(
  rawInput: unknown,
): Promise<{ success: true } | { success: false; error: string }> {
  const user = await getCurrentUser()
  if (!user) return { success: false, error: 'Vous devez être connecté.' }

  const authorizedRoles = [
    'utilisateur-verifie',
    'contributeur',
    'moderateur',
    'pretre',
    'super-admin',
  ]
  const userRole = typeof user.role === 'string' ? user.role : ''
  if (!authorizedRoles.includes(userRole)) {
    return { success: false, error: 'Votre compte doit être vérifié pour supprimer des messages.' }
  }

  const currentSupabaseUid = user.supabase_uid
  if (!currentSupabaseUid) {
    return { success: false, error: 'Utilisateur introuvable.' }
  }

  const parsed = InputSchema.safeParse(rawInput)
  if (!parsed.success) return { success: false, error: 'Données invalides.' }

  const supabase = await createServerClient()

  const { error } = await supabase
    .from('messages')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', parsed.data.messageId)
    .eq('sender_id', currentSupabaseUid)
    .gt('created_at', new Date(Date.now() - 10 * 60 * 1000).toISOString())
    .is('deleted_at', null)

  if (error) {
    return { success: false, error: 'Impossible de supprimer ce message.' }
  }

  return { success: true }
}
