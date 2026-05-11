import { describe, expect, it, vi, beforeEach } from 'vitest'
import type { BasePayload } from 'payload'

// ─── Mocks ─────────────────────────────────────────────────────────────────

const mockLoggerInfo = vi.hoisted(() => vi.fn())
const mockLoggerError = vi.hoisted(() => vi.fn())
const mockLoggerWarn = vi.hoisted(() => vi.fn())

vi.mock('@/lib/logger', () => ({
  logger: { info: mockLoggerInfo, error: mockLoggerError, warn: mockLoggerWarn },
}))

const mockResolveRecipients = vi.hoisted(() => vi.fn())
vi.mock('@/lib/notifications/resolve-recipients', () => ({
  resolveRecipients: mockResolveRecipients,
}))

const mockShouldNotify = vi.hoisted(() => vi.fn().mockReturnValue(true))
vi.mock('@/lib/notifications/should-notify', () => ({
  shouldNotify: mockShouldNotify,
}))

const mockUpsertOrIncrement = vi.hoisted(() => vi.fn().mockResolvedValue({ id: 99 }))
vi.mock('@/lib/notifications/create-notification', () => ({
  createNotification: vi.fn(),
  upsertOrIncrementNotification: mockUpsertOrIncrement,
}))

const mockEnqueue = vi.hoisted(() => vi.fn().mockResolvedValue(undefined))
vi.mock('@/lib/notifications/notification-queue', () => ({
  enqueueNotification: mockEnqueue,
}))

const mockAddToDigest = vi.hoisted(() => vi.fn().mockResolvedValue(undefined))
vi.mock('@/lib/notifications/digest-queue', () => ({
  addToDigestQueue: mockAddToDigest,
}))

import { dispatch } from '@/lib/notifications/dispatcher'
import type { DispatchEvent } from '@/lib/notifications/dispatcher-types'

// ─── Helpers ───────────────────────────────────────────────────────────────

function makePayload(updateFn = vi.fn().mockResolvedValue({})) {
  return { update: updateFn } as unknown as BasePayload
}

function makeRecipient(overrides?: object) {
  return {
    id: 1,
    pushSubscription: {
      endpoint: 'https://push.example.com',
      keys: { p256dh: 'key', auth: 'auth' },
    },
    notifPrefs: null,
    paroisse: { slug: 'bethleem' },
    emailDigestOptIn: true,
    ...overrides,
  }
}

function makeAnnoncePublishedEvent(): DispatchEvent {
  return {
    collection: 'annonces',
    operation: 'update',
    doc: {
      id: 1,
      titre: 'Test',
      slug: 'test',
      statut: 'published',
      paroisse: { id: 1, slug: 'bethleem' },
    },
    previousDoc: {
      id: 1,
      titre: 'Test',
      slug: 'test',
      statut: 'draft',
      paroisse: { id: 1, slug: 'bethleem' },
    },
  }
}

beforeEach(() => {
  vi.clearAllMocks()
  mockResolveRecipients.mockResolvedValue([makeRecipient()])
  mockShouldNotify.mockReturnValue(true)
})

// ─── Tests ─────────────────────────────────────────────────────────────────

describe('dispatch()', () => {
  it('crée une notif in-app et enqueues push pour une annonce publiée', async () => {
    const payload = makePayload()
    await dispatch(payload, makeAnnoncePublishedEvent())

    expect(mockUpsertOrIncrement).toHaveBeenCalledTimes(1)
    expect(mockUpsertOrIncrement).toHaveBeenCalledWith(
      payload,
      expect.objectContaining({ userId: 1, type: 'annonce' }),
    )
    expect(mockEnqueue).toHaveBeenCalledTimes(1)
  })

  it('1 seul appel enqueueNotification pour N destinataires push', async () => {
    const recipients = [
      makeRecipient({ id: 1 }),
      makeRecipient({ id: 2 }),
      makeRecipient({ id: 3 }),
    ]
    mockResolveRecipients.mockResolvedValue(recipients)

    await dispatch(makePayload(), makeAnnoncePublishedEvent())

    // Toujours 1 seul appel push même avec 3 destinataires
    expect(mockEnqueue).toHaveBeenCalledTimes(1)
    // Mais upsert in-app = 1 par user
    expect(mockUpsertOrIncrement).toHaveBeenCalledTimes(3)
  })

  it('ne crée pas de notif in-app si shouldNotify=false pour inApp', async () => {
    mockShouldNotify.mockImplementation(
      (_user: unknown, ctx: { channel: string }) => ctx.channel !== 'inApp',
    )

    await dispatch(makePayload(), makeAnnoncePublishedEvent())

    expect(mockUpsertOrIncrement).not.toHaveBeenCalled()
    expect(mockEnqueue).toHaveBeenCalledTimes(1) // push reste actif
  })

  it('ne fait rien si aucun intent produit (collection inconnue)', async () => {
    const event: DispatchEvent = {
      collection: 'messages-prive',
      operation: 'update',
      doc: { id: 1 },
    }
    await dispatch(makePayload(), event)

    expect(mockUpsertOrIncrement).not.toHaveBeenCalled()
    expect(mockEnqueue).not.toHaveBeenCalled()
  })

  it('résiste à une erreur dans resolveRecipients sans propager', async () => {
    mockResolveRecipients.mockRejectedValue(new Error('DB error'))

    await expect(dispatch(makePayload(), makeAnnoncePublishedEvent())).resolves.not.toThrow()
    expect(mockLoggerError).toHaveBeenCalled()
  })

  it('ajoute au digest si emailDigest=true et user.emailDigestOptIn=true', async () => {
    await dispatch(makePayload(), makeAnnoncePublishedEvent())
    expect(mockAddToDigest).toHaveBeenCalledTimes(1)
  })

  it("n'ajoute pas au digest si emailDigest=false", async () => {
    // Homélie → emailDigest = true, mais pour vérifier les branches, on crée un event sans digest
    const event: DispatchEvent = {
      collection: 'missions',
      operation: 'update',
      doc: {
        id: 4,
        titre: 'M',
        slug: 'm',
        statut: 'ouverte',
        notifPushEnvoyee: false,
        paroisse: { id: 1, slug: 'bethleem' },
      },
      previousDoc: { id: 4, statut: 'pourvue', paroisse: { id: 1, slug: 'bethleem' } },
    }
    await dispatch(makePayload(), event)
    expect(mockAddToDigest).not.toHaveBeenCalled()
  })

  it('marque notifDispatchedAt sur le doc après dispatch', async () => {
    const updateFn = vi.fn().mockResolvedValue({})
    await dispatch(makePayload(updateFn), makeAnnoncePublishedEvent())

    expect(updateFn).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: 'annonces',
        id: 1,
        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
        data: expect.objectContaining({ notifDispatchedAt: expect.any(String) }),
        context: { skipNotificationHook: true },
      }),
    )
  })

  it('ignore les erreurs sur notifDispatchedAt sans propager', async () => {
    const updateFn = vi.fn().mockRejectedValue(new Error('update failed'))
    await expect(
      dispatch(makePayload(updateFn), makeAnnoncePublishedEvent()),
    ).resolves.not.toThrow()
    expect(mockLoggerWarn).toHaveBeenCalled()
  })

  it('ne call pas enqueueNotification si aucun user avec push subscription', async () => {
    mockResolveRecipients.mockResolvedValue([makeRecipient({ pushSubscription: null })])

    await dispatch(makePayload(), makeAnnoncePublishedEvent())

    expect(mockEnqueue).not.toHaveBeenCalled()
    expect(mockUpsertOrIncrement).toHaveBeenCalledTimes(1)
  })

  it('résiste à une erreur dans un producteur sans affecter les autres', async () => {
    // On mock ALL_PRODUCERS pour que le 1er throw et le 2e (via annonces) retourne un intent
    // En pratique on teste que dispatch() ne rejette pas si le producteur jette
    // Le producteur homelies jette si on lui passe un event annonces (collection !== homelies → null, pas throw)
    // Pour simuler une vraie erreur : on crée un event avec une collection connue mais un doc malformé
    // Le producteur annonces fera un accès à doc.statut → si doc=null ça throw
    const event: DispatchEvent = {
      collection: 'annonces',
      operation: 'update',
      doc: null, // va faire throw dans le producteur
      previousDoc: null,
    }
    // Le dispatcher doit swallow l'erreur du producteur
    await expect(dispatch(makePayload(), event)).resolves.not.toThrow()
    // L'erreur du producteur est loggée
    expect(mockLoggerError).toHaveBeenCalledWith(
      expect.objectContaining({ op: 'notification.dispatch.error' }),
      'Erreur producteur ignorée',
    )
  })

  it('ne crée aucune notif si shouldNotify=false pour tous les canaux', async () => {
    mockShouldNotify.mockReturnValue(false)
    mockResolveRecipients.mockResolvedValue([makeRecipient()])

    await dispatch(makePayload(), makeAnnoncePublishedEvent())

    expect(mockUpsertOrIncrement).not.toHaveBeenCalled()
    expect(mockEnqueue).not.toHaveBeenCalled()
    expect(mockAddToDigest).not.toHaveBeenCalled()
  })

  it('ne crée pas de push si shouldNotify=false pour push (mais inApp actif)', async () => {
    mockShouldNotify.mockImplementation(
      (_user: unknown, ctx: { channel: string }) => ctx.channel !== 'push',
    )

    await dispatch(makePayload(), makeAnnoncePublishedEvent())

    expect(mockEnqueue).not.toHaveBeenCalled()
    expect(mockUpsertOrIncrement).toHaveBeenCalledTimes(1) // inApp toujours actif
  })

  it('ne crée pas de digest si shouldNotify=false pour email (mais inApp/push actifs)', async () => {
    mockShouldNotify.mockImplementation(
      (_user: unknown, ctx: { channel: string }) => ctx.channel !== 'email',
    )

    await dispatch(makePayload(), makeAnnoncePublishedEvent())

    expect(mockAddToDigest).not.toHaveBeenCalled()
    expect(mockUpsertOrIncrement).toHaveBeenCalledTimes(1) // inApp toujours actif
    expect(mockEnqueue).toHaveBeenCalledTimes(1) // push toujours actif
  })
})
