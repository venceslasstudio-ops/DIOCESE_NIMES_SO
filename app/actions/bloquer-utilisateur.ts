'use server'

import { z } from 'zod'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'

import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { createServerClient } from '@/lib/supabase/server'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'
import { logger } from '@/lib/logger'

const InputSchema = z.object({
  conversationId: z.uuid(),
})

export async function bloquerUtilisateur(
  rawInput: unknown,
): Promise<{ success: false; error: string }> {
  const ip = (await headers()).get('cf-connecting-ip') ?? 'unknown'
  const { allowed } = await checkKVRateLimit(`blocage:${ip}`, 5, 86400)
  if (!allowed) {
    return { success: false, error: 'Trop de blocages. Réessayez demain.' }
  }

  const user = await getCurrentUser()
  if (!user) return { success: false, error: 'Vous devez être connecté.' }

  const currentSupabaseUid = user.supabase_uid
  if (!currentSupabaseUid) {
    return { success: false, error: 'Utilisateur introuvable.' }
  }

  const parsed = InputSchema.safeParse(rawInput)
  if (!parsed.success) return { success: false, error: 'Données invalides.' }

  const supabase = await createServerClient()

  // Vérifier participation
  const { data: conv } = await supabase
    .from('conversations')
    .select('id, participant_1_id, participant_2_id, blocked_by')
    .eq('id', parsed.data.conversationId)
    .or(`participant_1_id.eq.${currentSupabaseUid},participant_2_id.eq.${currentSupabaseUid}`)
    .maybeSingle<{
      id: string
      participant_1_id: string
      participant_2_id: string
      blocked_by: string | null
    }>()

  if (!conv) return { success: false, error: 'Conversation introuvable.' }
  if (conv.blocked_by) return { success: false, error: 'Cette conversation est déjà bloquée.' }

  // Empêcher l'auto-blocage
  const otherId =
    conv.participant_1_id === currentSupabaseUid ? conv.participant_2_id : conv.participant_1_id
  if (otherId === currentSupabaseUid) {
    return { success: false, error: 'Impossible de vous bloquer vous-même.' }
  }

  await supabase
    .from('conversations')
    .update({ blocked_by: currentSupabaseUid })
    .eq('id', conv.id)

  logger.info({
    op: 'moderation.blocage',
    conversationId: conv.id,
    blockerHash: currentSupabaseUid.slice(0, 8),
  })

  redirect('/messagerie?blocked=1')
}
