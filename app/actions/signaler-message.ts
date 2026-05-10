'use server'

import { z } from 'zod'
import { headers } from 'next/headers'

import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { createServerClient } from '@/lib/supabase/server'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'
import { logger } from '@/lib/logger'

const InputSchema = z.object({
  messageId: z.uuid(),
  raison: z.string().max(200).optional(),
})

export async function signalerMessage(
  rawInput: unknown,
): Promise<{ success: true } | { success: false; error: string }> {
  const ip = (await headers()).get('cf-connecting-ip') ?? 'unknown'
  const { allowed } = await checkKVRateLimit(`signalement:${ip}`, 10, 3600)
  if (!allowed) {
    return { success: false, error: 'Trop de signalements. Réessayez dans une heure.' }
  }

  const user = await getCurrentUser()
  if (!user) return { success: false, error: 'Vous devez être connecté.' }

  const currentSupabaseUid = user.supabase_uid
  if (!currentSupabaseUid) {
    return { success: false, error: 'Utilisateur introuvable.' }
  }

  const parsed = InputSchema.safeParse(rawInput)
  if (!parsed.success) return { success: false, error: 'Données invalides.' }

  const { messageId, raison } = parsed.data

  const supabase = await createServerClient()

  // Vérifier que le message existe et que l'utilisateur est participant de la conversation
  const { data: msg } = await supabase
    .from('messages')
    .select('id, conversation_id, sender_id, nb_signalements, flagge')
    .eq('id', messageId)
    .single<{
      id: string
      conversation_id: string
      sender_id: string
      nb_signalements: number
      flagge: boolean
    }>()

  if (!msg) {
    return { success: false, error: 'Message introuvable.' }
  }

  // Vérifier participation à la conversation
  const { data: conv } = await supabase
    .from('conversations')
    .select('id, participant_1_id, participant_2_id')
    .eq('id', msg.conversation_id)
    .or(`participant_1_id.eq.${currentSupabaseUid},participant_2_id.eq.${currentSupabaseUid}`)
    .maybeSingle()

  if (!conv) {
    return { success: false, error: "Vous n'avez pas accès à cette conversation." }
  }

  // Empêcher l'auto-signalement
  if (msg.sender_id === currentSupabaseUid) {
    return { success: false, error: 'Vous ne pouvez pas signaler vos propres messages.' }
  }

  // Insertion du signalement (unicité garantie par contrainte DB)
  const { error: insertError } = await supabase.from('signalements_messages').insert({
    message_id: messageId,
    signaleur_id: currentSupabaseUid,
    raison: raison ?? null,
  })

  if (insertError) {
    if (insertError.code === '23505') {
      return { success: false, error: 'Vous avez déjà signalé ce message.' }
    }
    return { success: false, error: 'Erreur lors du signalement.' }
  }

  // Incrémenter nb_signalements et potentiellement flagger
  const newNb = msg.nb_signalements + 1
  const shouldFlag = newNb >= 3

  await supabase
    .from('messages')
    .update({
      nb_signalements: newNb,
      flagge: shouldFlag,
    })
    .eq('id', messageId)

  logger.info({
    op: 'moderation.signalement',
    messageId,
    signaleurHash: currentSupabaseUid.slice(0, 8),
    nbSignalements: newNb,
    flagge: shouldFlag,
  })

  if (newNb > 5) {
    logger.warn({
      op: 'moderation.signalement.critique',
      messageId,
      nbSignalements: newNb,
    })
  }

  return { success: true }
}
