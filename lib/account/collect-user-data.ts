import type { Payload } from 'payload'
import { createClient } from '@supabase/supabase-js'

import { getSupabasePublicConfig, getSupabaseSecretKey } from '../env'
import { summarizeMessage } from './summarize-message'

export interface CollectedUserData {
  profile: Record<string, unknown>
  annonces: unknown[]
  commentaires: unknown[]
  reactions: unknown[]
  intentions: unknown[]
  inscriptions: unknown[]
  missions: unknown[]
  messages: unknown[]
  notifications: unknown[]
  auditLogs: unknown[]
  blockedUsers: unknown[]
  calendarTokens: unknown[]
  preferences: {
    notifPrefs?: Record<string, unknown> | null
    privacyPrefs?: Record<string, unknown> | null
    appearancePrefs?: Record<string, unknown> | null
  }
  consents: {
    acceptedCguVersion?: string | null
    acceptedConfidentialiteVersion?: string | null
  }
  newsletter: { subscribed: boolean }
}

function getSupabaseAdminClient() {
  const { url } = getSupabasePublicConfig()
  const key = getSupabaseSecretKey()
  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}

export async function collectUserData(
  payload: Payload,
  userId: string | number,
): Promise<CollectedUserData> {
  const id = String(userId)

  // Récupérer le supabase_uid du user pour les requêtes Supabase
  const userDoc = (await payload.findByID({
    collection: 'utilisateurs',
    id: userId,
    depth: 0,
    overrideAccess: true,
  })) as unknown as { supabase_uid?: string | null; pushSubscription?: unknown }

  const supabaseUid = userDoc.supabase_uid

  // Profil (exclut pushSubscription pour sécurité)
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { pushSubscription, ...profileRaw } = userDoc as Record<string, unknown>
  const profile = profileRaw

  // Annonces (Payload)
  const annoncesRes = await payload.find({
    collection: 'annonces',
    where: { auteur: { equals: userId } },
    depth: 0,
    limit: 1000,
    overrideAccess: true,
  })

  // Intentions de prière (Payload) — pas de filtre auteur car non lié à user
  const intentionsRes = await payload.find({
    collection: 'intentions-priere',
    depth: 0,
    limit: 1000,
    overrideAccess: true,
  })
  // Intentions n'ont pas de lien direct utilisateur ; on inclut toutes
  // mais on note que seules les non-anonymes pourraient théoriquement être liées.

  // Inscriptions (Payload)
  const inscriptionsRes = await payload.find({
    collection: 'inscriptions',
    where: { user: { equals: userId } },
    depth: 0,
    limit: 1000,
    overrideAccess: true,
  })

  // Missions (Payload)
  const missionsRes = await payload.find({
    collection: 'missions',
    where: { user: { equals: userId } },
    depth: 0,
    limit: 1000,
    overrideAccess: true,
  })

  // Notifications (30 derniers jours)
  const thirtyDaysAgo = new Date()
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
  const notificationsRes = await payload.find({
    collection: 'notifications',
    where: {
      and: [
        { user: { equals: userId } },
        { createdAt: { greater_than_equal: thirtyDaysAgo.toISOString() } },
      ],
    },
    depth: 0,
    limit: 1000,
    overrideAccess: true,
  })

  // Audit logs
  const auditRes = await payload.find({
    collection: 'audit-logs',
    where: {
      or: [{ userId: { equals: id } }, { targetId: { equals: id } }],
    },
    depth: 0,
    limit: 1000,
    overrideAccess: true,
  })

  // Blocked users
  const blockedRes = await payload.find({
    collection: 'blocked-users',
    where: { user: { equals: userId } },
    depth: 0,
    limit: 1000,
    overrideAccess: true,
  })

  // Calendar tokens (sans token brut)
  const calendarTokensRes = await payload.find({
    collection: 'calendar-tokens',
    where: { user: { equals: userId } },
    depth: 0,
    limit: 1000,
    overrideAccess: true,
  })
  const calendarTokens = calendarTokensRes.docs.map((t) => {
    const doc = t as unknown as Record<string, unknown>
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { token, ...rest } = doc
    return rest
  })

  // ─── Supabase-only tables (commentaires, réactions, messages) ───
  let commentaires: unknown[] = []
  let reactions: unknown[] = []
  let messages: unknown[] = []

  if (supabaseUid) {
    const supabase = getSupabaseAdminClient()

    // Commentaires
    const { data: commentsData } = await supabase
      .from('annonce_commentaires')
      .select('*')
      .eq('user_id', supabaseUid)
      .order('created_at', { ascending: false })
      .limit(1000)
    commentaires = commentsData ?? []

    // Réactions
    const { data: reactionsData } = await supabase
      .from('annonce_reactions')
      .select('*')
      .eq('user_id', supabaseUid)
      .order('created_at', { ascending: false })
      .limit(1000)
    reactions = reactionsData ?? []

    // Messages (sent + received)
    const { data: messagesSent } = await supabase
      .from('messages')
      .select('*, sender:sender_id(nom, privacy_prefs)')
      .eq('sender_id', supabaseUid)
      .order('created_at', { ascending: false })
      .limit(1000)

    const { data: messagesReceived } = await supabase
      .from('messages')
      .select('*, sender:sender_id(nom, privacy_prefs)')
      .eq('recipient_id', supabaseUid)
      .order('created_at', { ascending: false })
      .limit(1000)

    interface RawMessage {
      id: unknown
      created_at: unknown
      content: string | null | undefined
      thread_id: unknown
      sender: { nom?: string | null; privacy_prefs?: { profileVisibility?: string } | null } | null
    }
    messages = [
      ...(messagesSent ?? []).map((m: RawMessage) => ({ ...m, direction: 'sent' })),
      ...(messagesReceived ?? []).map((m: RawMessage) => {
        const sender = m.sender ?? {}
        const senderName = sender.nom ?? 'Inconnu'
        const senderVisibility = sender.privacy_prefs?.profileVisibility ?? 'private'
        const summary = summarizeMessage(m.content ?? '', senderName, senderVisibility)
        return {
          id: m.id,
          createdAt: m.created_at,
          direction: 'received',
          senderDisplay: summary.senderDisplay,
          content: summary.content,
          type: summary.type,
          threadId: m.thread_id,
        }
      }),
    ]
  }

  return {
    profile,
    annonces: annoncesRes.docs,
    commentaires,
    reactions,
    intentions: intentionsRes.docs,
    inscriptions: inscriptionsRes.docs,
    missions: missionsRes.docs,
    messages,
    notifications: notificationsRes.docs,
    auditLogs: auditRes.docs,
    blockedUsers: blockedRes.docs,
    calendarTokens,
    preferences: {
      notifPrefs: (profile.notifPrefs as Record<string, unknown> | null | undefined) ?? null,
      privacyPrefs: (profile.privacyPrefs as Record<string, unknown> | null | undefined) ?? null,
      appearancePrefs:
        (profile.appearancePrefs as Record<string, unknown> | null | undefined) ?? null,
    },
    consents: {
      acceptedCguVersion: (profile.acceptedCguVersion as string | null | undefined) ?? null,
      acceptedConfidentialiteVersion:
        (profile.acceptedConfidentialiteVersion as string | null | undefined) ?? null,
    },
    newsletter: { subscribed: Boolean(profile.emailDigestOptIn) },
  }
}
