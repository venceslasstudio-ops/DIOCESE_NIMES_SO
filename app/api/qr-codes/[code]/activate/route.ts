import { type NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import { render } from '@react-email/render'

import { createServerClient } from '@/lib/supabase/server'
import { getSetting } from '@/lib/payload/getSettings'
import { canActivate } from '@/lib/qr/can-activate'
import { checkEmailFraud, checkIpBurst, anonymizeIp } from '@/lib/qr/anti-fraud'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'
import { createNotification } from '@/lib/notifications/create-notification'
import { getEnv } from '@/lib/env'
import { getResendClient } from '@/lib/email/resend'
import { checkAndIncrementResendQuota } from '@/lib/email/resend-quota'
import { logger } from '@/lib/logger'
import WelcomeVerifiedViaQrEmail from '@/lib/email/templates/welcome-verified-via-qr'

export const dynamic = 'force-dynamic'

/**
 * POST /api/qr-codes/[code]/activate
 *
 * Story 6.10 — Activation d'un QR code (vérification fast-track).
 *
 * Auth required. Vérifie le QR, anti-replay, anti-fraud,
 * met à jour l'utilisateur (verifie + paroisse), crée audit.
 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params
  const startMs = performance.now()

  // 1. Auth
  const supabase = await createServerClient()
  const {
    data: { user: sbUser },
  } = await supabase.auth.getUser()
  if (!sbUser) {
    return NextResponse.json({ error: 'Authentification requise.' }, { status: 401 })
  }

  // 1b. Origin check (CSRF)
  const origin = req.headers.get('origin')
  const env = getEnv()
  if (origin && !origin.startsWith(env.NEXT_PUBLIC_SITE_URL)) {
    return NextResponse.json({ error: 'Origine non autorisée.' }, { status: 403 })
  }

  // 2. Toggle global
  const settings = await getSetting().catch(() => null)
  if (!settings?.qrInvitationsEnabled) {
    return NextResponse.json(
      { error: 'Les invitations QR sont actuellement désactivées.' },
      { status: 410 },
    )
  }

  // 3. Rate-limit activation (5/5min/IP)
  const ip =
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    req.headers.get('x-real-ip') ??
    '127.0.0.1'
  const rateLimit = await checkKVRateLimit(`qr_activate_${ip}`, 5, 300)
  if (!rateLimit.allowed) {
    return NextResponse.json({ error: 'Trop de tentatives. Réessayez plus tard.' }, { status: 429 })
  }

  const payload = await getPayload({ config })

  // 4. Fetch QR code
  const { docs: qrDocs } = await payload.find({
    collection: 'invitation-qr-codes',
    where: { code: { equals: code } },
    limit: 1,
    depth: 2,
    overrideAccess: true,
  })
  const qr = qrDocs[0]

  const activationCheck = canActivate(
    qr
      ? {
          code: qr.code,
          validFrom: qr.validFrom,
          validUntil: qr.validUntil,
          maxUses: qr.maxUses ?? 100,
          usedCount: qr.usedCount ?? 0,
          revoked: qr.revoked,
        }
      : null,
  )
  if (!activationCheck.ok) {
    logger.info(
      {
        op: 'qr.verification_denied',
        code: '***masked***',
        reason: activationCheck.reason,
        status: activationCheck.status,
      },
      'qr.verification_denied',
    )
    return NextResponse.json({ error: activationCheck.reason }, { status: activationCheck.status })
  }

  if (!qr) {
    return NextResponse.json({ error: 'QR code introuvable.' }, { status: 404 })
  }

  // 4b. Runtime defense maxUses
  if ((qr.maxUses ?? 100) > 500) {
    logger.error(
      { op: 'qr.invalid_max_uses', qrCodeId: qr.id, maxUses: qr.maxUses },
      'maxUses > 500 détecté',
    )
    return NextResponse.json({ error: 'Configuration QR invalide.' }, { status: 500 })
  }

  // 5. Fetch Payload user
  const { docs: userDocs } = await payload.find({
    collection: 'utilisateurs',
    where: { supabase_uid: { equals: sbUser.id } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const user = userDocs[0]
  if (!user) {
    return NextResponse.json({ error: 'Utilisateur introuvable.' }, { status: 404 })
  }

  // 6. Anti-replay
  const { docs: existingUsages } = await payload.find({
    collection: 'qr-code-usages',
    where: {
      and: [{ qrCode: { equals: qr.id } }, { user: { equals: user.id } }],
    },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  if (existingUsages.length > 0) {
    logger.info(
      { op: 'qr.verification_denied', qrCodeId: qr.id, userId: user.id, reason: 'replay' },
      'qr.verification_denied.replay',
    )
    return NextResponse.json(
      { error: 'Vous avez déjà activé ce QR code.', redirectTo: '/parametres/verification' },
      { status: 409 },
    )
  }

  // 7. Anti-fraud (email)
  const emailFraud = checkEmailFraud(user.email)
  const isRecentAccount = Date.now() - new Date(sbUser.created_at).getTime() < 5 * 60 * 1000

  if (emailFraud.flagged && isRecentAccount) {
    // Créer usage avec verificationGranted = false + reason
    await payload.create({
      collection: 'qr-code-usages',
      data: {
        qrCode: qr.id,
        user: user.id,
        ip: anonymizeIp(ip),
        userAgent: req.headers.get('user-agent')?.slice(0, 200) ?? '',
        usedAt: new Date().toISOString(),
        verificationGranted: false,
        verificationReason: emailFraud.reason,
      } as unknown as never,
    })

    // Créer une VerificationRequest standard pour review modérateur
    const paroisseIdForReview =
      typeof qr.paroisse === 'object' ? (qr.paroisse as { id: number }).id : qr.paroisse
    const createdByIdForReview =
      typeof qr.createdBy === 'object' ? (qr.createdBy as { id: number }).id : qr.createdBy

    await payload.create({
      collection: 'verification-requests',
      data: {
        user: user.id,
        paroisseFrequentee: paroisseIdForReview,
        nomComplet: user.nom,
        status: 'en_attente',
        traitePar: createdByIdForReview,
        sources: {
          source: 'qr-inauguration',
          qrCodeId: qr.id,
          qrLabel: qr.label,
          fraudReason: emailFraud.reason,
        },
        createdAt: new Date().toISOString(),
      } as unknown as never,
    })

    logger.warn(
      { op: 'qr.suspicious_email', qrCodeId: qr.id, userId: user.id, reason: emailFraud.reason },
      'qr.suspicious_email',
    )
    return NextResponse.json(
      {
        verified: false,
        redirectTo: '/parametres/verification',
        message: 'Votre compte a été signalé pour vérification manuelle par un modérateur.',
      },
      { status: 202 },
    )
  }

  // 8. Anti-fraud (IP burst)
  const { docs: allUsages } = await payload.find({
    collection: 'qr-code-usages',
    where: { qrCode: { equals: qr.id } },
    limit: 1000,
    depth: 0,
    overrideAccess: true,
  })
  const ipFraud = checkIpBurst(
    allUsages.map((u) => ({
      ip: (u as unknown as { ip?: string }).ip,
      usedAt: (u as unknown as { usedAt: string }).usedAt,
    })),
    ip,
  )
  if (ipFraud.flagged) {
    logger.error(
      {
        op: 'qr.suspicious_burst',
        qrCodeId: qr.id,
        ipPrefix: anonymizeIp(ip),
        reason: ipFraud.reason,
      },
      'qr.suspicious_burst',
    )
    // Alerte super-admin via notification système
    try {
      const { docs: admins } = await payload.find({
        collection: 'utilisateurs',
        where: { role: { equals: 'super-admin' } },
        limit: 10,
        depth: 0,
        overrideAccess: true,
      })
      for (const admin of admins) {
        const adminUser = admin
        await createNotification(payload, {
          userId: adminUser.id,
          type: 'systeme',
          title: 'Alerte sécurité QR — burst IP détecté',
          body: `Burst suspect sur QR "${qr.label}" : ${ipFraud.reason ?? 'raison inconnue'}`,
          url: '/admin/collections/invitation-qr-codes',
        })
      }
    } catch {
      // Ne pas bloquer l'activation si la notif admin échoue
    }
  }

  // 9. Email vérifié ?
  if (qr.requiresEmailVerification && !sbUser.email_confirmed_at) {
    return NextResponse.json(
      { error: "Confirmez votre email d'abord (cliquez sur le lien Magic Link reçu)." },
      { status: 412 },
    )
  }

  // 10. Mettre à jour utilisateur
  const updateData: Record<string, unknown> = { verifie: true }
  if (qr.autoFollowParoisse && !user.paroisse) {
    const paroisseId =
      typeof qr.paroisse === 'object' ? (qr.paroisse as { id: number }).id : qr.paroisse
    if (paroisseId) {
      updateData.paroisse = paroisseId
    }
  }

  await payload.update({
    collection: 'utilisateurs',
    id: user.id,
    data: updateData,
  })

  // 11. Incrémenter usedCount
  await payload.update({
    collection: 'invitation-qr-codes',
    id: qr.id,
    data: { usedCount: (qr.usedCount ?? 0) + 1 },
  })

  // 12. Créer QrCodeUsages
  await payload.create({
    collection: 'qr-code-usages',
    data: {
      qrCode: qr.id,
      user: user.id,
      ip: anonymizeIp(ip),
      userAgent: req.headers.get('user-agent')?.slice(0, 200) ?? '',
      usedAt: new Date().toISOString(),
      verificationGranted: true,
      verificationReason: 'Activation réussie via QR',
    } as unknown as never,
  })

  // 13. Créer VerificationRequest rétrospective
  const paroisseId =
    typeof qr.paroisse === 'object' ? (qr.paroisse as { id: number }).id : qr.paroisse
  const createdById =
    typeof qr.createdBy === 'object' ? (qr.createdBy as { id: number }).id : qr.createdBy

  await payload.create({
    collection: 'verification-requests',
    data: {
      user: user.id,
      paroisseFrequentee: paroisseId,
      nomComplet: user.nom,
      status: 'accepte',
      traitePar: createdById,
      sources: { source: 'qr-inauguration', qrCodeId: qr.id, qrLabel: qr.label },
      createdAt: new Date().toISOString(),
      decidedAt: new Date().toISOString(),
    } as unknown as never,
  })

  // 14. Notification in-app + email welcome
  try {
    const paroisseNom =
      typeof qr.paroisse === 'object'
        ? ((qr.paroisse as { nom?: string }).nom ?? 'ta paroisse')
        : 'ta paroisse'

    await createNotification(payload, {
      userId: user.id,
      type: 'systeme',
      title: `Bienvenue dans la communauté vérifiée !`,
      body: `Tu es maintenant membre vérifié de ${paroisseNom} via l'événement « ${qr.label} ».`,
      url: '/parametres/verification',
    })

    const quotaOk = await checkAndIncrementResendQuota()
    if (quotaOk) {
      const reactElement = WelcomeVerifiedViaQrEmail({
        userName: user.nom,
        paroisseNom,
        eventLabel: qr.label,
        baseUrl: env.NEXT_PUBLIC_SITE_URL,
      })
      const [html, text] = await Promise.all([
        render(reactElement),
        render(reactElement, { plainText: true }),
      ])
      const client = getResendClient()
      await client.emails.send({
        from: `Paroisses Nîmes Sud-Ouest <${env.RESEND_FROM_EMAIL}>`,
        to: user.email,
        subject: 'Bienvenue dans la communauté vérifiée !',
        html,
        text,
      })
    }
  } catch {
    // Fire-and-forget : ne pas bloquer l'activation si notif/email échoue
  }

  const durationMs = Math.round(performance.now() - startMs)
  logger.info(
    { op: 'qr.verification_granted', qrCodeId: qr.id, userId: user.id, paroisseId, durationMs },
    'qr.verification_granted',
  )

  return NextResponse.json({
    verified: true,
    paroisse:
      typeof qr.paroisse === 'object' ? ((qr.paroisse as { nom?: string }).nom ?? null) : null,
    redirectTo: '/parametres/verification',
  })
}
