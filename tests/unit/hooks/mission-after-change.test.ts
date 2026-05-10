/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-argument, @typescript-eslint/unbound-method */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import type { PayloadRequest } from 'payload'

// ── Mocks (vi.hoisted) ───────────────────────────────────────────────────────
const mockPushMissionNotification = vi.hoisted(() => vi.fn().mockResolvedValue(undefined))
const mockEnqueueNotification = vi.hoisted(() => vi.fn().mockResolvedValue(undefined))

vi.mock('../../../lib/notifications/push-missions', () => ({
  pushMissionNotification: mockPushMissionNotification,
}))

vi.mock('../../../lib/notifications/notification-queue', () => ({
  enqueueNotification: mockEnqueueNotification,
}))

vi.mock('../../../lib/logger', () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  },
}))

// ── Import après mocks ────────────────────────────────────────────────────────
import { notifyMissionPublished } from '../../../hooks/notifyMissionPublished'
import type { Mission } from '@/payload-types'

// ── Helpers ───────────────────────────────────────────────────────────────────
function makeMission(overrides: Partial<Mission> = {}): Mission {
  return {
    id: 1,
    titre: 'Mission test',
    slug: 'mission-test',
    paroisse: { id: 1, slug: 'bethleem', nom: 'Bethléem', updatedAt: '', createdAt: '' },
    categoriemission: 'nettoyage',
    urgence: 'normale',
    statut: 'ouverte',
    notifPushEnvoyee: false,
    updatedAt: '2026-05-10T00:00:00.000Z',
    createdAt: '2026-05-10T00:00:00.000Z',
    ...overrides,
  }
}

function makePayload() {
  return {
    logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
    update: vi.fn().mockResolvedValue({}),
  }
}

function makeArgs({
  doc,
  previousDoc,
  operation = 'update',
  context = {},
}: {
  doc: Mission
  previousDoc?: Mission
  operation?: 'create' | 'update' | 'delete'
  context?: Record<string, unknown>
}) {
  const payload = makePayload()
  return {
    doc,
    previousDoc,
    req: {
      payload,
      context,
      user: null,
    } as unknown as PayloadRequest,
    collection: {} as any,
    context,
    operation,
  }
}

beforeEach(() => {
  vi.clearAllMocks()
  mockPushMissionNotification.mockResolvedValue(undefined)
  mockEnqueueNotification.mockResolvedValue(undefined)
})

// ── Tests ─────────────────────────────────────────────────────────────────────
describe('notifyMissionPublished hook', () => {
  it("déclenche la notification quand statut passe de 'annulee' à 'ouverte' (AC-1)", async () => {
    const doc = makeMission({ statut: 'ouverte', notifPushEnvoyee: false })
    const previousDoc = makeMission({ statut: 'annulee', notifPushEnvoyee: false })
    const args = makeArgs({ doc, previousDoc, operation: 'update' })

    await notifyMissionPublished(args as any)
    // Fire-and-forget : attendre la microtask
    await new Promise((r) => setTimeout(r, 10))

    expect(args.req.payload.update).toHaveBeenCalledWith({
      collection: 'missions',
      id: doc.id,
      data: { notifPushEnvoyee: true },
      context: { skipNotificationHook: true },
    })
    expect(mockEnqueueNotification).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'mission_nouvelle',
        title: expect.stringContaining('Nouvelle mission'),
        body: expect.stringContaining('Mission test'),
        data: expect.objectContaining({ missionId: doc.id }),
        targetNotifPref: 'benevolat',
      }),
    )
    expect(mockPushMissionNotification).toHaveBeenCalledWith(doc, args.req.payload)
  })

  it("ne déclenche PAS la notification sur create avec statut 'ouverte' (AC-1)", async () => {
    const doc = makeMission({ statut: 'ouverte', notifPushEnvoyee: false })
    const args = makeArgs({ doc, operation: 'create' })

    await notifyMissionPublished(args as any)
    await new Promise((r) => setTimeout(r, 10))

    expect(args.req.payload.update).not.toHaveBeenCalled()
    expect(mockEnqueueNotification).not.toHaveBeenCalled()
    expect(mockPushMissionNotification).not.toHaveBeenCalled()
  })

  it("ne déclenche PAS sur update sans changement de statut (AC-1)", async () => {
    const doc = makeMission({ statut: 'ouverte', notifPushEnvoyee: false })
    const previousDoc = makeMission({ statut: 'ouverte', notifPushEnvoyee: false })
    const args = makeArgs({ doc, previousDoc, operation: 'update' })

    await notifyMissionPublished(args as any)
    await new Promise((r) => setTimeout(r, 10))

    expect(args.req.payload.update).not.toHaveBeenCalled()
    expect(mockPushMissionNotification).not.toHaveBeenCalled()
  })

  it("ne déclenche PAS si notifPushEnvoyee déjà true (idempotence, AC-5)", async () => {
    const doc = makeMission({ statut: 'ouverte', notifPushEnvoyee: true })
    const previousDoc = makeMission({ statut: 'annulee', notifPushEnvoyee: false })
    const args = makeArgs({ doc, previousDoc, operation: 'update' })

    await notifyMissionPublished(args as any)
    await new Promise((r) => setTimeout(r, 10))

    expect(args.req.payload.update).not.toHaveBeenCalled()
    expect(mockPushMissionNotification).not.toHaveBeenCalled()
  })

  it("retourne immédiatement si req.context.skipNotificationHook est true (anti-boucle, AC-5)", async () => {
    const doc = makeMission({ statut: 'ouverte', notifPushEnvoyee: false })
    const previousDoc = makeMission({ statut: 'annulee', notifPushEnvoyee: false })
    const args = makeArgs({
      doc,
      previousDoc,
      operation: 'update',
      context: { skipNotificationHook: true },
    })

    await notifyMissionPublished(args as any)
    await new Promise((r) => setTimeout(r, 10))

    expect(args.req.payload.update).not.toHaveBeenCalled()
    expect(mockPushMissionNotification).not.toHaveBeenCalled()
  })

  it("ne déclenche PAS si statut reste 'annulee' (AC-1)", async () => {
    const doc = makeMission({ statut: 'annulee', notifPushEnvoyee: false })
    const previousDoc = makeMission({ statut: 'annulee', notifPushEnvoyee: false })
    const args = makeArgs({ doc, previousDoc, operation: 'update' })

    await notifyMissionPublished(args as any)
    await new Promise((r) => setTimeout(r, 10))

    expect(args.req.payload.update).not.toHaveBeenCalled()
    expect(mockPushMissionNotification).not.toHaveBeenCalled()
  })

  it("ne déclenche PAS si statut passe à 'pourvue' (AC-1)", async () => {
    const doc = makeMission({ statut: 'pourvue', notifPushEnvoyee: false })
    const previousDoc = makeMission({ statut: 'ouverte', notifPushEnvoyee: false })
    const args = makeArgs({ doc, previousDoc, operation: 'update' })

    await notifyMissionPublished(args as any)
    await new Promise((r) => setTimeout(r, 10))

    expect(args.req.payload.update).not.toHaveBeenCalled()
    expect(mockPushMissionNotification).not.toHaveBeenCalled()
  })
})
