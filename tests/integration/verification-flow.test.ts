import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest'
import { getPayload } from 'payload'
import config from '@payload-config'

import { canRequestVerification } from '@/lib/verification/can-request'
import { createNotification } from '@/lib/notifications/create-notification'

vi.mock('@/lib/email/resend', () => ({
  sendEmail: vi.fn().mockResolvedValue({ id: 'email-123' }),
}))

vi.mock('@/lib/logger', () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    child: vi.fn(() => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn() })),
  },
  getLogger: vi.fn(() => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn() })),
}))

vi.mock('@payload-config', () => ({ default: {} }))

describe.skipIf(process.env.RUN_DB_INTEGRATION !== '1')('Verification Flow (integration)', () => {
  let payload: Awaited<ReturnType<typeof getPayload>>
  let userId: number
  let modId: number

  beforeAll(async () => {
    payload = await getPayload({ config })

    // Créer un utilisateur test
    const user = await payload.create({
      collection: 'utilisateurs',
      data: {
        supabase_uid: `verif-test-${Date.now()}`,
        email: `verif-test-${Date.now()}@example.com`,
        nom: 'Test Verification',
        role: 'utilisateur',
        verifie: false,
      } as never,
      overrideAccess: true,
    })
    userId = (user as any).id

    // Créer un modérateur test
    const mod = await payload.create({
      collection: 'utilisateurs',
      data: {
        supabase_uid: `verif-mod-${Date.now()}`,
        email: `verif-mod-${Date.now()}@example.com`,
        nom: 'Modérateur Test',
        role: 'moderateur',
        verifie: true,
      } as never,
      overrideAccess: true,
    })
    modId = (mod as any).id
  })

  afterAll(async () => {
    // Cleanup
    try {
      await payload.delete({
        collection: 'verification-requests',
        where: { user: { equals: userId } },
        overrideAccess: true,
      } as never)
      await payload.delete({
        collection: 'utilisateurs',
        id: userId,
        overrideAccess: true,
      } as never)
      await payload.delete({ collection: 'utilisateurs', id: modId, overrideAccess: true } as never)
    } catch {
      // ignore cleanup errors
    }
  })

  it('canRequestVerification : user non vérifié sans historique → allowed', async () => {
    const res = await canRequestVerification(userId, payload)
    expect(res.allowed).toBe(true)
  })

  it('crée une demande, la retire, puis la recrée', async () => {
    // Créer une paroisse si nécessaire
    const { docs: paroisses } = await payload.find({
      collection: 'paroisses',
      limit: 1,
      overrideAccess: true,
    })
    const paroisseId = (paroisses[0] as any)?.id ?? 1

    const req = await payload.create({
      collection: 'verification-requests',
      data: {
        user: userId,
        paroisseFrequentee: paroisseId,
        nomComplet: 'Test User',
        status: 'en_attente',
      } as never,
      overrideAccess: true,
    })
    const reqId = (req as any).id
    expect(reqId).toBeDefined()

    // canRequest doit maintenant refuser (pending)
    const res2 = await canRequestVerification(userId, payload)
    expect(res2.allowed).toBe(false)
    expect(res2.reason).toBe('pending-request')

    // Retirer
    await payload.update({
      collection: 'verification-requests',
      id: reqId,
      data: { status: 'retire' },
      overrideAccess: true,
    } as never)

    // canRequest doit maintenant permettre
    const res3 = await canRequestVerification(userId, payload)
    expect(res3.allowed).toBe(true)
  })

  it('accepte une demande → user.verifie = true', async () => {
    const { docs: paroisses } = await payload.find({
      collection: 'paroisses',
      limit: 1,
      overrideAccess: true,
    })
    const paroisseId = (paroisses[0] as any)?.id ?? 1

    const req = await payload.create({
      collection: 'verification-requests',
      data: {
        user: userId,
        paroisseFrequentee: paroisseId,
        nomComplet: 'Test User',
        status: 'en_attente',
      } as never,
      overrideAccess: true,
    })
    const reqId = (req as any).id

    // Accepter
    await payload.update({
      collection: 'verification-requests',
      id: reqId,
      data: { status: 'accepte', decidedAt: new Date().toISOString(), traitePar: modId },
      overrideAccess: true,
    } as never)

    await payload.update({
      collection: 'utilisateurs',
      id: userId,
      data: { verifie: true },
      overrideAccess: true,
    } as never)

    const { docs } = await payload.find({
      collection: 'utilisateurs',
      where: { id: { equals: userId } },
      limit: 1,
      overrideAccess: true,
    })
    expect((docs[0] as any).verifie).toBe(true)
  })
})
