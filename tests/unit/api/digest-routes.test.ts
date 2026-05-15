import { beforeEach, describe, expect, it, vi } from 'vitest'
import { type NextRequest } from 'next/server'

const mocks = vi.hoisted(() => ({
  getCurrentUser: vi.fn(),
  getPayload: vi.fn(),
  checkKVRateLimit: vi.fn(),
  composeDigest: vi.fn(),
  currentWeekISO: vi.fn(),
  renderDigest: vi.fn(),
  verifyUnsubscribeToken: vi.fn(),
  loggerInfo: vi.fn(),
  loggerError: vi.fn(),
}))

vi.mock('@/lib/auth/getCurrentUser', () => ({ getCurrentUser: mocks.getCurrentUser }))
vi.mock('payload', () => ({ getPayload: mocks.getPayload, buildConfig: vi.fn() }))
vi.mock('@payload-config', () => ({ default: {} }))
vi.mock('@/lib/rate-limit/kv', () => ({ checkKVRateLimit: mocks.checkKVRateLimit }))
vi.mock('@/lib/notifications/compose-digest', () => ({
  composeDigest: mocks.composeDigest,
  currentWeekISO: mocks.currentWeekISO,
}))
vi.mock('@/lib/notifications/render-digest', () => ({
  renderDigest: mocks.renderDigest,
  verifyUnsubscribeToken: mocks.verifyUnsubscribeToken,
}))
vi.mock('@/lib/logger', () => ({
  logger: { info: mocks.loggerInfo, error: mocks.loggerError },
}))

import { POST as previewRoute } from '@/app/api/digest/preview/route'
import { GET as unsubscribeRoute } from '@/app/api/digest/unsubscribe/route'

interface PreviewJson {
  subject: string
  html: string
  recipientPreview: { id: number }
}

interface MockPayload {
  find: ReturnType<typeof vi.fn>
  update: ReturnType<typeof vi.fn>
}

function nextReq(url: string, init?: RequestInit): NextRequest {
  const req = new Request(url, init) as Request & { nextUrl: URL }
  req.nextUrl = new URL(url)
  return req as unknown as NextRequest
}

const recipientUser = {
  id: 7,
  email: 'samy@example.com',
  nom: 'Samy Martin',
  role: 'utilisateur',
  emailDigestOptIn: true,
  archived: false,
  notifPrefs: { digestEmail: { enabled: true }, byParoisse: { bethleem: { enabled: true } } },
  paroisse: { slug: 'bethleem', nom: 'Bethléem' },
}

beforeEach(() => {
  vi.clearAllMocks()
  mocks.getCurrentUser.mockResolvedValue({ id: 1, role: 'super-admin' })
  mocks.checkKVRateLimit.mockResolvedValue({ allowed: true, retryAfterSeconds: 0, remaining: 29 })
  mocks.currentWeekISO.mockReturnValue('2026-W19')
  mocks.composeDigest.mockResolvedValue({
    weekISO: '2026-W19',
    totalCount: 0,
    isEmpty: true,
    sections: {},
    hiddenCounts: {},
  })
  mocks.renderDigest.mockResolvedValue({
    subject: 'Sujet',
    preheader: 'Preheader',
    html: '<p>ok</p>',
    text: 'ok',
  })
  mocks.getPayload.mockResolvedValue({
    find: vi.fn(() => Promise.resolve({ docs: [recipientUser] })),
    update: vi.fn(() => Promise.resolve({})),
  })
  mocks.verifyUnsubscribeToken.mockReturnValue(true)
})

describe('digest API routes', () => {
  it('POST /api/digest/preview refuse les non staff autorisés', async () => {
    mocks.getCurrentUser.mockResolvedValue({ id: 2, role: 'moderateur' })

    const res = await previewRoute(
      nextReq('http://localhost:3000/api/digest/preview', { method: 'POST', body: '{}' }),
    )

    expect(res.status).toBe(401)
    expect(mocks.composeDigest).not.toHaveBeenCalled()
  })

  it('POST /api/digest/preview retourne le rendu sans envoyer de mail', async () => {
    const res = await previewRoute(
      nextReq('http://localhost:3000/api/digest/preview', {
        method: 'POST',
        body: JSON.stringify({ weekISO: '2026-W19', recipientId: 7 }),
      }),
    )
    const json = (await res.json()) as PreviewJson

    expect(res.status).toBe(200)
    expect(json.subject).toBe('Sujet')
    expect(json.html).toBe('<p>ok</p>')
    expect(json.recipientPreview.id).toBe(7)
    expect(mocks.composeDigest).toHaveBeenCalledWith(expect.anything(), '2026-W19')
    expect(mocks.renderDigest).toHaveBeenCalled()
  })

  it('GET /api/digest/unsubscribe refuse une signature invalide', async () => {
    mocks.verifyUnsubscribeToken.mockReturnValue(false)

    const res = await unsubscribeRoute(
      nextReq('http://localhost:3000/api/digest/unsubscribe?token=bad&userId=7&weekISO=2026-W19'),
    )

    expect(res.status).toBe(403)
  })

  it('GET /api/digest/unsubscribe désactive opt-in et digestEmail.enabled', async () => {
    const payload: MockPayload = {
      find: vi.fn(() => Promise.resolve({ docs: [recipientUser] })),
      update: vi.fn(() => Promise.resolve({})),
    }
    mocks.getPayload.mockResolvedValue(payload)

    const res = await unsubscribeRoute(
      nextReq('http://localhost:3000/api/digest/unsubscribe?token=valid&userId=7&weekISO=2026-W19'),
    )

    expect(res.status).toBe(200)
    expect(payload.update).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: 'utilisateurs',
        id: 7,
        data: expect.objectContaining({
          emailDigestOptIn: false,
          notifPrefs: expect.objectContaining({
            digestEmail: expect.objectContaining({ enabled: false }) as unknown,
          }) as unknown,
        }) as unknown,
        overrideAccess: true,
      }),
    )
  })
})
