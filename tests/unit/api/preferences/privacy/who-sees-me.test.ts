import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockUser = {
  id: 1,
  email: 'test@test.com',
  privacyPrefs: {
    version: 1,
    profileVisibility: 'paroisse',
    messageFromWhom: 'paroisse',
    vieParoisseDisplay: 'initial',
    searchableInDirectory: false,
    showInBenevolatBoard: true,
    allowComments: true,
    cookies: { analytics: true, preferences: true },
  },
  paroisse: 10,
}

vi.mock('@/lib/auth/getCurrentUser', () => ({
  getCurrentUser: vi.fn(),
}))

vi.mock('@/lib/logger', () => ({
  logger: { info: vi.fn(), error: vi.fn() },
}))

vi.mock('payload', () => ({
  getPayload: vi.fn(),
}))

vi.mock('@payload-config', () => ({ default: {} }))

import { GET } from '@/app/api/preferences/privacy/who-sees-me/route'
import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { getPayload } from 'payload'

function mockPayload(countValue: number) {
  vi.mocked(getPayload).mockResolvedValue({
    count: vi.fn().mockResolvedValue({ totalDocs: countValue }),
  } as unknown as Awaited<ReturnType<typeof getPayload>>)
}

describe('GET /api/preferences/privacy/who-sees-me', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns 401 when not authenticated', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(null)
    const res = await GET()
    expect(res.status).toBe(401)
  })

  it('returns estimatedCount=0 for private visibility', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue({
      ...mockUser,
      privacyPrefs: { ...mockUser.privacyPrefs, profileVisibility: 'private' },
    } as unknown as Awaited<ReturnType<typeof getCurrentUser>>)
    const res = await GET()
    expect(res.status).toBe(200)
    const data = (await res.json()) as Record<string, unknown>
    expect(data.visibleTo).toBe('private')
    expect(data.estimatedCount).toBe(0)
  })

  it('returns estimatedCount=-1 for public visibility', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue({
      ...mockUser,
      privacyPrefs: { ...mockUser.privacyPrefs, profileVisibility: 'public' },
    } as unknown as Awaited<ReturnType<typeof getCurrentUser>>)
    const res = await GET()
    expect(res.status).toBe(200)
    const data = (await res.json()) as Record<string, unknown>
    expect(data.visibleTo).toBe('public')
    expect(data.estimatedCount).toBe(-1)
  })

  it('returns rounded count for paroisse visibility', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(
      mockUser as unknown as Awaited<ReturnType<typeof getCurrentUser>>,
    )
    mockPayload(42)
    const res = await GET()
    expect(res.status).toBe(200)
    const data = (await res.json()) as Record<string, unknown>
    expect(data.visibleTo).toBe('paroisse')
    expect(data.estimatedCount).toBe(40) // rounded to 5
  })

  it('returns rounded count for verifies visibility', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue({
      ...mockUser,
      privacyPrefs: { ...mockUser.privacyPrefs, profileVisibility: 'verifies' },
    } as unknown as Awaited<ReturnType<typeof getCurrentUser>>)
    mockPayload(123)
    const res = await GET()
    expect(res.status).toBe(200)
    const data = (await res.json()) as Record<string, unknown>
    expect(data.visibleTo).toBe('verifies')
    expect(data.estimatedCount).toBe(125) // rounded to 5
  })
})
