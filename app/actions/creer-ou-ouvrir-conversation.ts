'use server'

import { headers } from 'next/headers'
import { z } from 'zod'
import { getPayload } from 'payload'
import config from '@payload-config'

import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { createServerClient } from '@/lib/supabase/server'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'
import { logger } from '@/lib/logger'
import { trackEvent } from '@/lib/analytics/plausible'
import type { Utilisateur } from '@/payload-types'

const InputSchema = z.object({
  petiteAnnonceId: z.string().min(1),
})

export async function creerOuOuvrirConversation(
  rawInput: unknown,
): Promise<{ success: true; conversationId: string } | { success: false; error: string }> {
  const user = await getCurrentUser()
  if (!user) return { success: false, error: 'Vous devez être connecté.' }

  const ip = (await headers()).get('cf-connecting-ip') ?? 'unknown'
  const { allowed } = await checkKVRateLimit(`conversation:${ip}`, 5, 3600)
  if (!allowed) {
    return { success: false, error: 'Trop de conversations créées. Réessayez dans une heure.' }
  }

  const authorizedRoles = [
    'utilisateur-verifie',
    'contributeur',
    'moderateur',
    'pretre',
    'super-admin',
  ]
  const userRole = typeof user.role === 'string' ? user.role : ''
  if (!authorizedRoles.includes(userRole)) {
    return { success: false, error: 'Votre compte doit être vérifié pour contacter un paroissien.' }
  }

  const currentSupabaseUid = user.supabase_uid
  if (!currentSupabaseUid) {
    return { success: false, error: 'Utilisateur introuvable.' }
  }

  const parsed = InputSchema.safeParse(rawInput)
  if (!parsed.success) return { success: false, error: 'Données invalides.' }

  const payload = await getPayload({ config })

  let petiteAnnonce
  try {
    petiteAnnonce = await payload.findByID({
      collection: 'petites-annonces',
      id: parsed.data.petiteAnnonceId,
      depth: 1,
    })
  } catch {
    return { success: false, error: 'Petite annonce introuvable.' }
  }

  const auteurPayload = petiteAnnonce.auteur as Utilisateur | undefined
  const otherSupabaseUid = auteurPayload?.supabase_uid
  if (!otherSupabaseUid) {
    return { success: false, error: 'Utilisateur introuvable.' }
  }
  if (otherSupabaseUid === currentSupabaseUid) {
    return { success: false, error: 'Impossible de vous envoyer un message à vous-même.' }
  }

  const supabase = await createServerClient()

  // Chercher une conversation existante (les deux ordres possibles)
  const { data: existing } = await supabase
    .from('conversations')
    .select('id')
    .or(
      `and(participant_1_id.eq.${currentSupabaseUid},participant_2_id.eq.${otherSupabaseUid}),and(participant_1_id.eq.${otherSupabaseUid},participant_2_id.eq.${currentSupabaseUid})`,
    )
    .maybeSingle<{ id: string }>()

  if (existing) {
    return { success: true, conversationId: existing.id }
  }

  const { data: created, error } = await supabase
    .from('conversations')
    .insert({ participant_1_id: currentSupabaseUid, participant_2_id: otherSupabaseUid })
    .select('id')
    .single<{ id: string }>()

  // Race condition → UNIQUE rejette avec 23505 → re-fetch
  if (error?.code === '23505') {
    const { data: fallback } = await supabase
      .from('conversations')
      .select('id')
      .or(
        `and(participant_1_id.eq.${currentSupabaseUid},participant_2_id.eq.${otherSupabaseUid}),and(participant_1_id.eq.${otherSupabaseUid},participant_2_id.eq.${currentSupabaseUid})`,
      )
      .maybeSingle<{ id: string }>()
    if (fallback) {
      return { success: true, conversationId: fallback.id }
    }
    return { success: false, error: 'Impossible de créer la conversation.' }
  }

  // error peut exister avec un code différent de 23505
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
  if (error || !created) {
    return { success: false, error: 'Erreur lors de la création de la conversation.' }
  }

  logger.info({
    op: 'conversation.created',
    conversationId: created.id,
    source: 'petite_annonce',
    petiteAnnonceId: parsed.data.petiteAnnonceId,
  })

  trackEvent('Conversation Created', { source: 'petite_annonce' })

  return { success: true, conversationId: created.id }
}
