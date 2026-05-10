'use server'

import { z } from 'zod'

import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { createServerClient } from '@/lib/supabase/server'
import { logger } from '@/lib/logger'

const InputSchema = z.object({
  conversationId: z.uuid(),
})

export async function debloquerUtilisateur(
  rawInput: unknown,
): Promise<{ success: true } | { success: false; error: string }> {
  const user = await getCurrentUser()
  if (!user) return { success: false, error: 'Vous devez être connecté.' }

  const currentSupabaseUid = user.supabase_uid
  if (!currentSupabaseUid) {
    return { success: false, error: 'Utilisateur introuvable.' }
  }

  const parsed = InputSchema.safeParse(rawInput)
  if (!parsed.success) return { success: false, error: 'Données invalides.' }

  const supabase = await createServerClient()

  // Vérifier que l'utilisateur est bien celui qui a bloqué
  const { data: conv } = await supabase
    .from('conversations')
    .select('id, blocked_by')
    .eq('id', parsed.data.conversationId)
    .or(`participant_1_id.eq.${currentSupabaseUid},participant_2_id.eq.${currentSupabaseUid}`)
    .maybeSingle()

  if (!conv) return { success: false, error: 'Conversation introuvable.' }
  if (conv.blocked_by !== currentSupabaseUid) {
    return { success: false, error: 'Seul celui qui a bloqué peut débloquer.' }
  }

  await supabase.from('conversations').update({ blocked_by: null }).eq('id', conv.id)

  logger.info({
    op: 'moderation.deblocage',
    conversationId: conv.id,
    unblockerHash: currentSupabaseUid.slice(0, 8),
  })

  return { success: true }
}
