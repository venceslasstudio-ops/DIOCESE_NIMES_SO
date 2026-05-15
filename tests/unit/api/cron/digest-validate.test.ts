/**
 * @vitest-environment node
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'

// ─── Mocks ─────────────────────────────────────────────────────────────────

vi.mock('@/lib/env', () => ({
  getEnv: vi.fn(() => ({
    DIGEST_VALIDATION_TOKEN_SECRET: 'test-secret-32chars-aaaaaaaaaaaaaaaa',
    NEXT_PUBLIC_SITE_URL: 'http://localhost:3000',
    SITE_URL: 'http://localhost:3000',
  })),
}))

const mockFind = vi.fn()
const mockUpdate = vi.fn()

vi.mock('payload', () => ({
  getPayload: vi.fn(async () => ({ find: mockFind, update: mockUpdate })),
}))

vi.mock('@payload-config', () => ({ default: {} }))

vi.mock('@/lib/rate-limit/kv', () => ({
  checkKVRateLimit: vi.fn(async () => ({ allowed: true, retryAfterSeconds: 0, remaining: 9 })),
}))

vi.mock('@/lib/logger', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}))

// Import après mocks
const { makeValidationToken } = await import('@/lib/notifications/digest-validation-token')
const { GET: validateGET } = await import('@/app/api/digest/validate/route')
const { GET: cancelGET } = await import('@/app/api/digest/cancel/route')

// ─── Helpers ────────────────────────────────────────────────────────────────

const RUN_ID = 10
const USER_ID = 5
const PILOT_RUN = {
  id: RUN_ID,
  weekISO: '2026-W20',
  status: 'awaiting_validation',
  pilotRecipientIds: [{ userId: USER_ID }],
}
const SUPER_ADMIN_USER = { role: 'super-admin', archived: false }

function makeGetRequest(path: string, params: Record<string, string>) {
  const url = new URL(`http://localhost${path}`)
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v)
  return new NextRequest(url.toString())
}

// ─── Tests validate ─────────────────────────────────────────────────────────

describe('GET /api/digest/validate', () => {
  beforeEach(() => {
    mockFind.mockReset()
    mockUpdate.mockReset()
    mockFind
      .mockResolvedValueOnce({ docs: [PILOT_RUN] }) // run lookup
      .mockResolvedValueOnce({ docs: [SUPER_ADMIN_USER] }) // user role lookup
    mockUpdate.mockResolvedValue({ id: RUN_ID })
  })

  it('redirige vers /admin si token invalide', async () => {
    const req = makeGetRequest('/api/digest/validate', {
      runId: String(RUN_ID),
      token: 'bad.token',
    })
    const res = await validateGET(req)
    expect(res.status).toBe(307)
    expect(res.headers.get('location')).toContain('error')
  })

  it('redirige avec erreur si user pas super-admin/pretre', async () => {
    mockFind
      .mockReset()
      .mockResolvedValueOnce({ docs: [PILOT_RUN] })
      .mockResolvedValueOnce({ docs: [{ role: 'utilisateur', archived: false }] })
    const token = makeValidationToken(RUN_ID, USER_ID, 'validate')
    const req = makeGetRequest('/api/digest/validate', { runId: String(RUN_ID), token })
    const res = await validateGET(req)
    expect(res.headers.get('location')).toContain('error')
    expect(mockUpdate).not.toHaveBeenCalled()
  })

  it('redirige avec already_processed si run pas en awaiting_validation', async () => {
    mockFind
      .mockReset()
      .mockResolvedValueOnce({ docs: [{ ...PILOT_RUN, status: 'sent' }] })
      .mockResolvedValueOnce({ docs: [SUPER_ADMIN_USER] })
    const token = makeValidationToken(RUN_ID, USER_ID, 'validate')
    const req = makeGetRequest('/api/digest/validate', { runId: String(RUN_ID), token })
    const res = await validateGET(req)
    expect(res.headers.get('location')).toContain('already_processed')
  })

  it('met à jour le run en validated avec token valide + super-admin', async () => {
    const token = makeValidationToken(RUN_ID, USER_ID, 'validate')
    const req = makeGetRequest('/api/digest/validate', { runId: String(RUN_ID), token })
    const res = await validateGET(req)
    expect(res.status).toBe(307)
    expect(res.headers.get('location')).toContain('validated')
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        id: RUN_ID,
        data: expect.objectContaining({ status: 'validated', validatedBy: USER_ID }),
      }),
    )
  })
})

// ─── Tests cancel ───────────────────────────────────────────────────────────

describe('GET /api/digest/cancel', () => {
  beforeEach(() => {
    // mockReset vide la queue mockResolvedValueOnce (clearAllMocks ne le fait pas)
    mockFind.mockReset()
    mockUpdate.mockReset()
    mockFind
      .mockResolvedValueOnce({ docs: [PILOT_RUN] })
      .mockResolvedValueOnce({ docs: [SUPER_ADMIN_USER] })
    mockUpdate.mockResolvedValue({ id: RUN_ID })
  })

  it('rejette un token invalide', async () => {
    const req = makeGetRequest('/api/digest/cancel', { runId: String(RUN_ID), token: 'bad.token' })
    const res = await cancelGET(req)
    expect(res.headers.get('location')).toContain('error')
    expect(mockUpdate).not.toHaveBeenCalled()
  })

  it('annule le run en cancelled avec token valide', async () => {
    const token = makeValidationToken(RUN_ID, USER_ID, 'cancel')
    const req = makeGetRequest('/api/digest/cancel', { runId: String(RUN_ID), token })
    const res = await cancelGET(req)
    expect(res.status).toBe(307)
    expect(res.headers.get('location')).toContain('cancelled')
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: 'cancelled' }),
      }),
    )
  })

  it('ne peut pas annuler un run déjà envoyé', async () => {
    mockFind
      .mockReset()
      .mockResolvedValueOnce({ docs: [{ ...PILOT_RUN, status: 'sent' }] })
      .mockResolvedValueOnce({ docs: [SUPER_ADMIN_USER] })
    const token = makeValidationToken(RUN_ID, USER_ID, 'cancel')
    const req = makeGetRequest('/api/digest/cancel', { runId: String(RUN_ID), token })
    const res = await cancelGET(req)
    expect(res.headers.get('location')).toContain('already_processed')
    expect(mockUpdate).not.toHaveBeenCalled()
  })

  it('retourne erreur si runId manquant', async () => {
    const req = makeGetRequest('/api/digest/cancel', { token: 'sometoken' })
    const res = await cancelGET(req)
    expect(res.headers.get('location')).toContain('error')
  })
})
