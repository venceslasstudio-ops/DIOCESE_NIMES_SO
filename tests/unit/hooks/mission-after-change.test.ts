import { describe, it, expect, vi, beforeEach } from 'vitest'
import type { PayloadRequest } from 'payload'

// ── Mocks (vi.hoisted) ───────────────────────────────────────────────────────
const mockDispatch = vi.hoisted(() => vi.fn().mockResolvedValue(undefined))

vi.mock('../../../lib/notifications/dispatcher', () => ({
  dispatch: mockDispatch,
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
  mockDispatch.mockResolvedValue(undefined)
})

// ── Tests ─────────────────────────────────────────────────────────────────────
describe('notifyMissionPublished hook', () => {
  it("déclenche dispatch quand statut passe de 'annulee' à 'ouverte'", async () => {
    const doc = makeMission({ statut: 'ouverte', notifPushEnvoyee: false })
    const previousDoc = makeMission({ statut: 'annulee', notifPushEnvoyee: false })
    const args = makeArgs({ doc, previousDoc, operation: 'update' })

    notifyMissionPublished(args as any)
    await new Promise((r) => setTimeout(r, 10))

    expect(mockDispatch).toHaveBeenCalledOnce()
    expect(mockDispatch).toHaveBeenCalledWith(
      args.req.payload,
      expect.objectContaining({ collection: 'missions', operation: 'update' }),
    )
  })

  it("déclenche dispatch sur create avec statut 'ouverte' (publication directe)", async () => {
    const doc = makeMission({ statut: 'ouverte', notifPushEnvoyee: false })
    const args = makeArgs({ doc, operation: 'create' })

    notifyMissionPublished(args as any)
    await new Promise((r) => setTimeout(r, 10))

    expect(mockDispatch).toHaveBeenCalledOnce()
    expect(mockDispatch).toHaveBeenCalledWith(
      args.req.payload,
      expect.objectContaining({ collection: 'missions', operation: 'create' }),
    )
  })

  it("ne déclenche PAS dispatch sur create avec statut 'pourvue'", async () => {
    const doc = makeMission({ statut: 'pourvue', notifPushEnvoyee: false })
    const args = makeArgs({ doc, operation: 'create' })

    notifyMissionPublished(args as any)
    await new Promise((r) => setTimeout(r, 10))

    expect(mockDispatch).not.toHaveBeenCalled()
  })

  it('ne déclenche PAS sur update sans changement de statut', async () => {
    const doc = makeMission({ statut: 'ouverte', notifPushEnvoyee: false })
    const previousDoc = makeMission({ statut: 'ouverte', notifPushEnvoyee: false })
    const args = makeArgs({ doc, previousDoc, operation: 'update' })

    notifyMissionPublished(args as any)
    await new Promise((r) => setTimeout(r, 10))

    expect(mockDispatch).not.toHaveBeenCalled()
  })

  it('ne déclenche PAS si notifPushEnvoyee déjà true (idempotence legacy)', async () => {
    const doc = makeMission({ statut: 'ouverte', notifPushEnvoyee: true })
    const previousDoc = makeMission({ statut: 'annulee', notifPushEnvoyee: false })
    const args = makeArgs({ doc, previousDoc, operation: 'update' })

    notifyMissionPublished(args as any)
    await new Promise((r) => setTimeout(r, 10))

    expect(mockDispatch).not.toHaveBeenCalled()
  })

  it('retourne si req.context.skipNotificationHook est true (anti-boucle)', async () => {
    const doc = makeMission({ statut: 'ouverte', notifPushEnvoyee: false })
    const previousDoc = makeMission({ statut: 'annulee', notifPushEnvoyee: false })
    const args = makeArgs({
      doc,
      previousDoc,
      operation: 'update',
      context: { skipNotificationHook: true },
    })

    notifyMissionPublished(args as any)
    await new Promise((r) => setTimeout(r, 10))

    expect(mockDispatch).not.toHaveBeenCalled()
  })

  it("ne déclenche PAS si statut reste 'annulee'", async () => {
    const doc = makeMission({ statut: 'annulee', notifPushEnvoyee: false })
    const previousDoc = makeMission({ statut: 'annulee', notifPushEnvoyee: false })
    const args = makeArgs({ doc, previousDoc, operation: 'update' })

    notifyMissionPublished(args as any)
    await new Promise((r) => setTimeout(r, 10))

    expect(mockDispatch).not.toHaveBeenCalled()
  })

  it("ne déclenche PAS si statut passe à 'pourvue'", async () => {
    const doc = makeMission({ statut: 'pourvue', notifPushEnvoyee: false })
    const previousDoc = makeMission({ statut: 'ouverte', notifPushEnvoyee: false })
    const args = makeArgs({ doc, previousDoc, operation: 'update' })

    notifyMissionPublished(args as any)
    await new Promise((r) => setTimeout(r, 10))

    expect(mockDispatch).not.toHaveBeenCalled()
  })
})
