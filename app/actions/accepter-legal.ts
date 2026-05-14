'use server'

import { headers } from 'next/headers'
import { z } from 'zod'

import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { getPayload } from '@/lib/payload/getPayloadHMR'
import { createAdminClient } from '@/lib/supabase/server'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'
import { logger } from '@/lib/logger'
import { getCurrentLegalVersions } from '@/lib/legal/get-current-versions'
import { hashIdentifierForAudit } from '@/lib/security/hash-ip'

const InputSchema = z.object({
  docs: z.array(z.enum(['cgu', 'conf'])).min(1),
  isReaccept: z.boolean().optional().default(false),
})

export async function accepterLegal(
  rawInput: unknown,
): Promise<{ success: true } | { success: false; error: string }> {
  const h = await headers()
  const ip = h.get('cf-connecting-ip') ?? h.get('x-forwarded-for') ?? 'unknown'
  const ua = h.get('user-agent') ?? 'unknown'

  const { allowed } = await checkKVRateLimit(`legal_accept:${ip}`, 10, 60)
  if (!allowed) {
    return { success: false, error: 'Trop de tentatives. Réessayez plus tard.' }
  }

  const parsed = InputSchema.safeParse(rawInput)
  if (!parsed.success) {
    return { success: false, error: 'Données invalides.' }
  }

  const user = await getCurrentUser()
  if (!user) {
    return { success: false, error: 'Vous devez être connecté.' }
  }

  const payload = await getPayload()

  // Récupère les versions courantes
  const versions = await getCurrentLegalVersions()

  const docs = parsed.data.docs
  const isReaccept = parsed.data.isReaccept

  const updateData: Record<string, unknown> = {}

  if (docs.includes('cgu')) {
    updateData.cguAcceptedAt = new Date().toISOString()
    updateData.cguAcceptedVersion = versions.cgu ?? '1.0.0'
    updateData.cguAcceptedIp = ip
    updateData.cguAcceptedUserAgent = ua
    // Backward compat
    updateData.acceptedCguVersion = versions.cgu ?? '1.0.0'
  }

  if (docs.includes('conf')) {
    updateData.confAcceptedAt = new Date().toISOString()
    updateData.confAcceptedVersion = versions.confidentialite ?? '1.0.0'
    updateData.confAcceptedIp = ip
    updateData.confAcceptedUserAgent = ua
    // Backward compat
    updateData.acceptedConfidentialiteVersion = versions.confidentialite ?? '1.0.0'
  }

  // Mise à jour Payload
  await payload.update({
    collection: 'utilisateurs',
    id: user.id,
    data: updateData,
    overrideAccess: true,
  })

  // Sync Supabase app_metadata (JWT)
  try {
    const u = user as unknown as Record<string, unknown>
    const admin = createAdminClient()
    await admin.auth.admin.updateUserById(user.supabase_uid, {
      app_metadata: {
        cguAccepted: docs.includes('cgu') ? true : Boolean(u.cguAccepted),
        confAccepted: docs.includes('conf') ? true : Boolean(u.confAccepted),
        cguAcceptedVersion:
          (updateData.cguAcceptedVersion as string | undefined) ??
          (u.cguAcceptedVersion as string | undefined) ??
          null,
        confAcceptedVersion:
          (updateData.confAcceptedVersion as string | undefined) ??
          (u.confAcceptedVersion as string | undefined) ??
          null,
      },
    })
  } catch (err) {
    logger.warn({ op: 'legal.accept.supabase-sync-failed', userId: user.id, err: String(err) })
  }

  // Audit log : IP/UA hashés SHA-256 + sel (GDPR — pas d'IP en clair dans le
  // journal éternel ; l'IP en clair vit dans `utilisateurs.cguAcceptedIp` avec
  // une rétention contractuelle courte).
  try {
    const [ipHash, uaHash] = await Promise.all([
      hashIdentifierForAudit(ip),
      hashIdentifierForAudit(ua),
    ])
    await payload.create({
      collection: 'audit-logs',
      data: {
        userId: String(user.id),
        action: isReaccept ? 'legal.reaccepted' : 'legal.accepted',
        targetType: 'utilisateur',
        targetId: String(user.id),
        payloadDiff: {
          docs,
          versions: {
            cgu: versions.cgu,
            confidentialite: versions.confidentialite,
          },
          ipHash,
          uaHash,
        },
      },
      overrideAccess: true,
    })
  } catch (err) {
    logger.warn({ op: 'legal.accept.audit-failed', userId: user.id, err: String(err) })
  }

  logger.info({
    op: 'legal.acceptance.recorded',
    userId: user.id,
    docs,
    ip,
    ua: ua.slice(0, 50),
    versions,
  })

  return { success: true }
}
