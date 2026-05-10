'use server'

import { headers } from 'next/headers'
import { z } from 'zod'
import { getPayload } from 'payload'
import config from '@payload-config'

import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { createServerClient } from '@/lib/supabase/server'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'
import { getBadwordList } from '@/lib/moderation/get-badword-list'
import { checkBadwords } from '@/lib/moderation/badword-filter'
import { logger } from '@/lib/logger'
import { sendPush } from '@/lib/push/send-push'
import { trackEvent } from '@/lib/analytics/plausible'

const InputSchema = z.object({
  conversationId: z.string(),
  content: z.string().min(1).max(2000),
})

export async function envoyerMessage(
  rawInput: unknown,
): Promise<{ success: true } | { success: false; error: string }> {
  const ip = (await headers()).get('cf-connecting-ip') ?? 'unknown'
  const { allowed } = await checkKVRateLimit(`message:${ip}`, 60, 3600)
  if (!allowed) {
    return { success: false, error: 'Trop de messages envoyés. Réessayez dans une heure.' }
  }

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
    return { success: false, error: 'Votre compte doit être vérifié pour envoyer des messages.' }
  }

  const currentSupabaseUid = user.supabase_uid
  if (!currentSupabaseUid) {
    return { success: false, error: 'Utilisateur introuvable.' }
  }

  const parsed = InputSchema.safeParse(rawInput)
  if (!parsed.success) return { success: false, error: 'Données invalides.' }

  const { conversationId, content } = parsed.data

  const supabase = await createServerClient()

  // Vérifier que l'utilisateur est participant et que la conversation n'est pas bloquée
  const { data: conversation } = await supabase
    .from('conversations')
    .select('id, participant_1_id, participant_2_id, blocked_by')
    .eq('id', conversationId)
    .or(`participant_1_id.eq.${currentSupabaseUid},participant_2_id.eq.${currentSupabaseUid}`)
    .maybeSingle<{
      id: string
      participant_1_id: string
      participant_2_id: string
      blocked_by: string | null
    }>()

  if (!conversation) {
    return { success: false, error: 'Conversation introuvable ou accès non autorisé.' }
  }
  if (conversation.blocked_by) {
    return { success: false, error: 'Cette conversation est bloquée.' }
  }

  // Filtre badwords
  const payload = await getPayload({ config })
  const badwordsList = await getBadwordList(payload)
  const { hasBadword } = checkBadwords(content, badwordsList)
  if (hasBadword) {
    return { success: false, error: 'Votre message contient des termes non autorisés.' }
  }

  const { data: msg } = await supabase
    .from('messages')
    .insert({ conversation_id: conversationId, sender_id: currentSupabaseUid, content })
    .select()
    .single<{ created_at: string }>()

  if (!msg) {
    return { success: false, error: "Erreur lors de l'envoi du message." }
  }

  const isParticipant1 = conversation.participant_1_id === currentSupabaseUid
  const recipientIsParticipant1 = !isParticipant1
  const recipientIsParticipant2 = isParticipant1

  // Mise à jour de la conversation (last_message_at, preview, unread_count)
  const updateData: Record<string, unknown> = {
    last_message_at: msg.created_at,
    last_message_preview: content.slice(0, 100),
  }

  if (recipientIsParticipant1) {
    await supabase.rpc('increment_unread', {
      conv_id: conversationId,
      field_name: 'unread_count_1',
      amount: 1,
    })
  } else if (recipientIsParticipant2) {
    await supabase.rpc('increment_unread', {
      conv_id: conversationId,
      field_name: 'unread_count_2',
      amount: 1,
    })
  }

  await supabase.from('conversations').update(updateData).eq('id', conversationId)

  logger.info({
    op: 'message.sent',
    conversationId,
    senderHash: currentSupabaseUid.slice(0, 8),
    contentLength: content.length,
  })

  trackEvent('Message Sent')

  // Notification push fire-and-forget
  const recipientSupabaseUid = isParticipant1
    ? conversation.participant_2_id
    : conversation.participant_1_id

  void sendPushNotification(recipientSupabaseUid, conversationId, payload).catch(() => {
    // Silence
  })

  return { success: true }
}

async function sendPushNotification(
  recipientSupabaseUid: string,
  conversationId: string,
  payload: Awaited<ReturnType<typeof getPayload>>,
): Promise<void> {
  try {
    const { docs: utilisateurs } = await payload.find({
      collection: 'utilisateurs',
      where: { supabase_uid: { equals: recipientSupabaseUid } },
      limit: 1,
      depth: 0,
    })
    const recipient = utilisateurs[0]
    if (!recipient) return

    const notifPrefs =
      typeof recipient.notifPrefs === 'object' && recipient.notifPrefs !== null
        ? (recipient.notifPrefs as Record<string, unknown>)
        : {}
    if (notifPrefs.communaute !== true) return

    const pushSubscription =
      typeof recipient.pushSubscription === 'object' &&
      recipient.pushSubscription !== null &&
      'endpoint' in recipient.pushSubscription
        ? (recipient.pushSubscription as {
            endpoint: string
            keys: { p256dh: string; auth: string }
          })
        : null
    if (!pushSubscription) return

    await sendPush(pushSubscription, {
      title: 'Nouveau message',
      body: 'Vous avez reçu un message',
      icon: '/icons/192.png',
      data: { url: `/messagerie/${conversationId}` },
    })

    logger.info({
      op: 'message.push',
      conversationId,
      delivered: true,
    })
  } catch {
    logger.info({
      op: 'message.push',
      conversationId,
      delivered: false,
    })
  }
}
