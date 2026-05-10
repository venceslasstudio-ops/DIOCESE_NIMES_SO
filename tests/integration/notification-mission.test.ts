/**
 * Story 4.8 — Notification mission paroisse (pushMissionNotification)
 *
 * Teste le filtrage des destinataires dans `pushMissionNotification` :
 * - seuls les utilisateurs avec notifPrefs.benevolat=true reçoivent la push
 * - les utilisateurs benevolat=false sont exclus même s'ils ont un abonnement
 * - les utilisateurs sans pushSubscription sont exclus même si benevolat=true
 * - le filtre de paroisse est appliqué (utilisateurs de la bonne paroisse)
 * - sendPush est appelé avec le bon payload (titre, body, data)
 * - test de la logique de batch (BATCH_SIZE = 50)
 *
 * Ce test couvre `lib/notifications/push-missions.ts` en mockant sendPush
 * directement (Epic 5 remplacera sendPush par l'implémentation réelle).
 *
 * Note complémentaire : le hook `notifyMissionPublished` qui déclenche
 * pushMissionNotification est couvert dans tests/unit/hooks/mission-after-change.test.ts.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import type { BasePayload } from 'payload'

// ─── Mocks hoistés ─────────────────────────────────────────────────────────

const mockSendPush = vi.hoisted(() => vi.fn().mockResolvedValue(undefined))

vi.mock('@/lib/push/send-push', () => ({
  sendPush: mockSendPush,
}))

vi.mock('@/lib/logger', () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  },
}))

// ─── Import après mocks ────────────────────────────────────────────────────
import { pushMissionNotification } from '@/lib/notifications/push-missions'
import type { Mission } from '@/payload-types'

// ─── Fixtures ──────────────────────────────────────────────────────────────

const PAROISSE_BETHLEEM = {
  id: 1,
  slug: 'bethleem',
  nom: 'Bethléem',
  updatedAt: '',
  createdAt: '',
}

function makeMission(overrides: Partial<Mission> = {}): Mission {
  // Le fixture utilise un objet Paroisse simplifié — cast via unknown
  // pour éviter de devoir renseigner tous les champs optionnels de Paroisse
  return {
    id: 10,
    titre: 'Mission nettoyage église',
    slug: 'mission-nettoyage-eglise',
    paroisse: PAROISSE_BETHLEEM,
    categoriemission: 'nettoyage',
    urgence: 'normale',
    statut: 'ouverte',
    notifPushEnvoyee: false,
    updatedAt: '2026-05-10T00:00:00.000Z',
    createdAt: '2026-05-10T00:00:00.000Z',
    ...overrides,
  }
}

function makePushSubscription(id: string) {
  return {
    endpoint: `https://fcm.googleapis.com/fcm/send/${id}`,
    keys: {
      p256dh: `p256dh-${id}`,
      auth: `auth-${id}`,
    },
  }
}

function makeUser(
  id: string,
  {
    benevol = true,
    hasPush = true,
    paroisseSlug = 'bethleem',
  }: { benevol?: boolean; hasPush?: boolean; paroisseSlug?: string } = {},
) {
  return {
    id,
    email: `${id}@paroisse.fr`,
    notifPrefs: { benevolat: benevol },
    pushSubscription: hasPush ? makePushSubscription(id) : null,
    paroisse: { slug: paroisseSlug },
  }
}

function makePayload(utilisateurs: ReturnType<typeof makeUser>[]): Partial<BasePayload> {
  return {
    find: vi.fn().mockResolvedValue({
      docs: utilisateurs,
      totalDocs: utilisateurs.length,
    }),
    logger: {
      info: vi.fn(),
      warn: vi.fn(),
      error: vi.fn(),
    } as unknown as BasePayload['logger'],
  }
}

// ─── Tests ─────────────────────────────────────────────────────────────────

describe('pushMissionNotification — filtrage des destinataires', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockSendPush.mockResolvedValue(undefined)
  })

  it('AC-1 : envoie la push au user avec notifPrefs.benevolat=true et pushSubscription', async () => {
    const user = makeUser('user-ok', { benevol: true, hasPush: true })
    const payload = makePayload([user])
    const mission = makeMission()

    await pushMissionNotification(mission, payload as BasePayload)

    expect(mockSendPush).toHaveBeenCalledOnce()
    expect(mockSendPush).toHaveBeenCalledWith(
      expect.objectContaining({ endpoint: user.pushSubscription?.endpoint }),

      expect.objectContaining({
        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
        title: expect.stringContaining('mission'),
        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
        body: expect.stringContaining('Mission nettoyage'),
      }),
    )
  })

  it("AC-2 : n'envoie PAS la push si notifPrefs.benevolat=false", async () => {
    const user = makeUser('user-no-benevol', { benevol: false, hasPush: true })
    const payload = makePayload([user])
    const mission = makeMission()

    await pushMissionNotification(mission, payload as BasePayload)

    expect(mockSendPush).not.toHaveBeenCalled()
  })

  it("AC-3 : n'envoie PAS la push si pushSubscription est null (même si benevolat=true)", async () => {
    const user = makeUser('user-no-push', { benevol: true, hasPush: false })
    const payload = makePayload([user])
    const mission = makeMission()

    await pushMissionNotification(mission, payload as BasePayload)

    expect(mockSendPush).not.toHaveBeenCalled()
  })

  it('AC-4 : envoie uniquement aux users benevolat=true parmi un groupe mixte', async () => {
    const users = [
      makeUser('user-a', { benevol: true, hasPush: true }), // doit recevoir
      makeUser('user-b', { benevol: false, hasPush: true }), // exclu benevolat
      makeUser('user-c', { benevol: true, hasPush: false }), // exclu push
      makeUser('user-d', { benevol: true, hasPush: true }), // doit recevoir
      makeUser('user-e', { benevol: false, hasPush: false }), // double exclusion
    ]
    const payload = makePayload(users)
    const mission = makeMission()

    await pushMissionNotification(mission, payload as BasePayload)

    expect(mockSendPush).toHaveBeenCalledTimes(2)

    const calledEndpoints = mockSendPush.mock.calls.map(
      (call: unknown[]) => (call[0] as { endpoint: string }).endpoint,
    )
    expect(calledEndpoints).toContain(makePushSubscription('user-a').endpoint)
    expect(calledEndpoints).toContain(makePushSubscription('user-d').endpoint)
    expect(calledEndpoints).not.toContain(makePushSubscription('user-b').endpoint)
  })

  it('AC-5 : payload push contient les bonnes données mission (titre, slug, id)', async () => {
    const user = makeUser('user-data', { benevol: true, hasPush: true })
    const payload = makePayload([user])
    const mission = makeMission({
      titre: 'Aide alimentaire Saint-Pierre',
      slug: 'aide-alimentaire-saint-pierre',
      id: 99,
      categoriemission: 'autre',
      paroisse: {
        ...PAROISSE_BETHLEEM,
        slug: 'saint-pierre',
        nom: 'Saint-Pierre',
      } as unknown as Mission['paroisse'],
    })

    await pushMissionNotification(mission, payload as BasePayload)

    expect(mockSendPush).toHaveBeenCalledOnce()
    const pushArg = mockSendPush.mock.calls[0] as [
      unknown,
      { title: string; body: string; data: Record<string, unknown> },
    ]
    const pushPayload = pushArg[1]

    expect(pushPayload.title).toContain('mission')
    expect(pushPayload.body).toContain('Aide alimentaire Saint-Pierre')
    expect(pushPayload.body).toContain('Saint-Pierre') // nom de la paroisse
    expect(pushPayload.data).toMatchObject({
      url: '/communaute/benevolat/aide-alimentaire-saint-pierre',
      missionId: 99,
      categorie: 'autre',
    })
  })

  it('AC-6 : notifPrefs null ou undefined → user exclu (valeur par défaut sûre)', async () => {
    const userNullPrefs = {
      id: 'user-null-prefs',
      email: 'null@paroisse.fr',
      notifPrefs: null,
      pushSubscription: makePushSubscription('user-null-prefs'),
      paroisse: { slug: 'bethleem' },
    }
    const userUndefinedPrefs = {
      id: 'user-undef-prefs',
      email: 'undef@paroisse.fr',
      notifPrefs: undefined,
      pushSubscription: makePushSubscription('user-undef-prefs'),
      paroisse: { slug: 'bethleem' },
    }
    const payload = makePayload([userNullPrefs, userUndefinedPrefs] as unknown as ReturnType<
      typeof makeUser
    >[])
    const mission = makeMission()

    await pushMissionNotification(mission, payload as BasePayload)

    expect(mockSendPush).not.toHaveBeenCalled()
  })

  it('AC-7 : requête Payload utilise le bon slug de paroisse comme filtre', async () => {
    const findMock = vi.fn().mockResolvedValue({ docs: [], totalDocs: 0 })
    const payload = {
      find: findMock,
      logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
    } as unknown as BasePayload

    const mission = makeMission({
      paroisse: {
        ...PAROISSE_BETHLEEM,
        slug: 'saint-cesaire',
        nom: 'Saint-Césaire',
      } as unknown as Mission['paroisse'],
    })

    await pushMissionNotification(mission, payload)

    expect(findMock).toHaveBeenCalledOnce()
    const callArgs = findMock.mock.calls[0] as [
      { where: { and: { or: Record<string, unknown>[] }[] } },
    ]
    const whereClause = JSON.stringify(callArgs[0].where)
    expect(whereClause).toContain('saint-cesaire')
  })

  it("AC-8 : aucune push envoyée si la DB ne retourne pas d'utilisateurs pour la paroisse", async () => {
    const payload = makePayload([]) // DB vide
    const mission = makeMission()

    await pushMissionNotification(mission, payload as BasePayload)

    expect(mockSendPush).not.toHaveBeenCalled()
  })

  it('AC-9 : une erreur sendPush partielle ne bloque pas les autres envois', async () => {
    const users = [
      makeUser('user-ok-1', { benevol: true, hasPush: true }),
      makeUser('user-error', { benevol: true, hasPush: true }),
      makeUser('user-ok-2', { benevol: true, hasPush: true }),
    ]
    const payload = makePayload(users)
    const mission = makeMission()

    // user-error lève une exception
    mockSendPush
      .mockResolvedValueOnce(undefined) // user-ok-1 : OK
      .mockRejectedValueOnce(new Error('push endpoint gone')) // user-error : KO
      .mockResolvedValueOnce(undefined) // user-ok-2 : OK

    // Ne doit pas lever d'exception globale
    await expect(pushMissionNotification(mission, payload as BasePayload)).resolves.toBeUndefined()

    // Les 3 sendPush ont bien été appelés malgré l'erreur intermédiaire
    expect(mockSendPush).toHaveBeenCalledTimes(3)
  })
})

describe('pushMissionNotification — batch processing (> 50 destinataires)', () => {
  it('envoie en lots de 50 (BATCH_SIZE) sans perdre de destinataires', async () => {
    const BATCH_SIZE = 50
    const TOTAL = 120

    const users = Array.from({ length: TOTAL }, (_, i) =>
      makeUser(`user-batch-${String(i)}`, { benevol: true, hasPush: true }),
    )
    const payload = makePayload(users)
    const mission = makeMission()

    await pushMissionNotification(mission, payload as BasePayload)

    // Tous les 120 destinataires éligibles doivent recevoir la push
    expect(mockSendPush).toHaveBeenCalledTimes(TOTAL)

    // Vérifier que le dernier batch (qui contient < BATCH_SIZE éléments) a bien été traité
    const lastCall = mockSendPush.mock.calls[TOTAL - 1] as [{ endpoint: string }, unknown]
    expect(lastCall[0].endpoint).toContain(`user-batch-${String(TOTAL - 1)}`)

    expect(TOTAL % BATCH_SIZE).not.toBe(0) // sanity check : on a bien un batch partiel
  })
})
