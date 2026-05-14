import { describe, it, expect, vi, beforeEach } from 'vitest'

// Mocks
vi.mock('next/headers', () => ({ headers: vi.fn() }))
vi.mock('@/lib/auth/getCurrentUser', () => ({ getCurrentUser: vi.fn() }))
vi.mock('@/lib/payload/getPayloadHMR', () => ({ getPayload: vi.fn() }))
vi.mock('@/lib/supabase/server', () => ({ createAdminClient: vi.fn() }))
vi.mock('@/lib/rate-limit/kv', () => ({ checkKVRateLimit: vi.fn() }))
vi.mock('@/lib/logger', () => ({ logger: { info: vi.fn(), warn: vi.fn() } }))
vi.mock('@/lib/legal/get-current-versions', () => ({ getCurrentLegalVersions: vi.fn() }))

import { headers } from 'next/headers'
import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { getPayload } from '@/lib/payload/getPayloadHMR'
import { createAdminClient } from '@/lib/supabase/server'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'
import { getCurrentLegalVersions } from '@/lib/legal/get-current-versions'
import { accepterLegal } from '@/app/actions/accepter-legal'

describe('accepterLegal', () => {
  const mockHeaders = {
    get: vi.fn((name: string) => {
      if (name === 'cf-connecting-ip') return '1.2.3.4'
      if (name === 'user-agent') return 'TestAgent/1.0'
      return null
    }),
  }

  const mockPayload = {
    update: vi.fn().mockResolvedValue({}),
    create: vi.fn().mockResolvedValue({}),
  }

  const mockAdminClient = {
    auth: {
      admin: {
        updateUserById: vi.fn().mockResolvedValue({}),
      },
    },
  }

  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(headers).mockResolvedValue(mockHeaders as any)
    vi.mocked(checkKVRateLimit).mockResolvedValue({ allowed: true } as any)
    vi.mocked(getCurrentUser).mockResolvedValue({
      id: 'user-1',
      supabase_uid: 'sb-1',
      cguAccepted: false,
      confAccepted: false,
    } as any)
    vi.mocked(getPayload).mockResolvedValue(mockPayload as any)
    vi.mocked(createAdminClient).mockReturnValue(mockAdminClient as any)
    vi.mocked(getCurrentLegalVersions).mockResolvedValue({
      cgu: '1.0.0',
      confidentialite: '1.0.0',
      mentionsLegales: '1.0.0',
    })
  })

  it('returns error when not authenticated', async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(null)
    const result = await accepterLegal({ docs: ['cgu'] })
    expect(result).toEqual({ success: false, error: 'Vous devez être connecté.' })
  })

  it('returns error on rate limit', async () => {
    vi.mocked(checkKVRateLimit).mockResolvedValue({ allowed: false } as any)
    const result = await accepterLegal({ docs: ['cgu'] })
    expect(result).toEqual({ success: false, error: 'Trop de tentatives. Réessayez plus tard.' })
  })

  it('records cgu acceptance with metadata', async () => {
    const result = await accepterLegal({ docs: ['cgu'] })
    expect(result).toEqual({ success: true })

    expect(mockPayload.update).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: 'utilisateurs',
        id: 'user-1',
        data: expect.objectContaining({
          cguAcceptedAt: expect.any(String),
          cguAcceptedVersion: '1.0.0',
          cguAcceptedIp: '1.2.3.4',
          cguAcceptedUserAgent: 'TestAgent/1.0',
        }),
      }),
    )
  })

  it('records conf acceptance with metadata', async () => {
    const result = await accepterLegal({ docs: ['conf'] })
    expect(result).toEqual({ success: true })

    expect(mockPayload.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          confAcceptedAt: expect.any(String),
          confAcceptedVersion: '1.0.0',
          confAcceptedIp: '1.2.3.4',
          confAcceptedUserAgent: 'TestAgent/1.0',
        }),
      }),
    )
  })

  it('syncs supabase app_metadata', async () => {
    await accepterLegal({ docs: ['cgu', 'conf'] })
    expect(mockAdminClient.auth.admin.updateUserById).toHaveBeenCalledWith(
      'sb-1',
      expect.objectContaining({
        app_metadata: expect.objectContaining({
          cguAccepted: true,
          confAccepted: true,
          cguAcceptedVersion: '1.0.0',
          confAcceptedVersion: '1.0.0',
        }),
      }),
    )
  })

  it('creates audit log', async () => {
    await accepterLegal({ docs: ['cgu'] })
    expect(mockPayload.create).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: 'audit-logs',
        data: expect.objectContaining({
          action: 'legal.accepted',
          userId: 'user-1',
        }),
      }),
    )
  })

  it('creates reaccepted audit log when isReaccept=true', async () => {
    await accepterLegal({ docs: ['cgu'], isReaccept: true })
    expect(mockPayload.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          action: 'legal.reaccepted',
        }),
      }),
    )
  })
})
