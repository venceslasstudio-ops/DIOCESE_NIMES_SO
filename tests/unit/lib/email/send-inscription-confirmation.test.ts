import { describe, it, expect, vi, beforeEach } from 'vitest'

import { sendInscriptionConfirmation } from '@/lib/email/send-inscription-confirmation'
import { checkAndIncrementResendQuota } from '@/lib/email/resend-quota'
import { logger } from '@/lib/logger'
import type { Evenement, Inscription } from '@/payload-types'

const mockResendSend = vi.fn()

vi.mock('@/lib/email/resend', () => ({
  getResendClient: vi.fn(() => ({
    emails: { send: mockResendSend },
  })),
}))

vi.mock('@/lib/email/resend-quota', () => ({
  checkAndIncrementResendQuota: vi.fn(),
}))

vi.mock('@/lib/email/cancel-token', () => ({
  generateCancelToken: vi.fn().mockResolvedValue('test-cancel-token'),
}))

vi.mock('@/lib/payload/getBranding', () => ({
  getBranding: vi.fn().mockResolvedValue({ logoMainUrl: null }),
}))

vi.mock('@react-email/render', () => ({
  render: vi
    .fn()
    .mockImplementation((_, opts?: { plainText?: boolean }) =>
      Promise.resolve(opts?.plainText ? 'Plain text' : '<html>test</html>'),
    ),
}))

vi.mock('@/lib/env', () => ({
  getEnv: vi.fn().mockReturnValue({
    NEXT_PUBLIC_SITE_URL: 'http://localhost:3000',
    RESEND_FROM_EMAIL: 'noreply@nimes-sud.catholique.fr',
  }),
}))

vi.mock('@/lib/logger', () => ({
  logger: {
    child: vi.fn().mockReturnValue({
      info: vi.fn(),
      warn: vi.fn(),
      error: vi.fn(),
    }),
    warn: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  },
}))

describe('sendInscriptionConfirmation', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const baseParams = {
    userEmail: 'test@example.com',
    userName: 'Marie Dupont',
    evenement: {
      id: 1,
      titre: 'Messe dominicale',
      slug: 'messe-dominicale',
      dateDebut: '2026-06-15T10:00:00',
      lieu: 'Église Saint-Pierre',
      paroisses: [{ nom: 'Paroisse Saint-Pierre' }],
    } as unknown as Evenement,
    inscription: {
      id: 99,
      adultes: 2,
      enfants: 1,
      utilisateur: 1,
    } as unknown as Inscription,
    baseUrl: 'http://localhost:3000',
  }

  it('envoie un email si le quota est OK', async () => {
    vi.mocked(checkAndIncrementResendQuota).mockResolvedValue(true)
    mockResendSend.mockResolvedValue({ data: { id: 'email-123' }, error: null })

    await sendInscriptionConfirmation(baseParams)

    expect(checkAndIncrementResendQuota).toHaveBeenCalled()
    expect(mockResendSend).toHaveBeenCalledWith(
      expect.objectContaining({
        from: 'Paroisses Nîmes Sud-Ouest <noreply@nimes-sud.catholique.fr>',
        to: 'test@example.com',
        subject: "Confirmation d'inscription — Messe dominicale",
        html: '<html>test</html>',
        text: 'Plain text',
      }),
    )
  })

  it("skip l'envoi et log un warn si le quota est dépassé", async () => {
    vi.mocked(checkAndIncrementResendQuota).mockResolvedValue(false)

    await sendInscriptionConfirmation(baseParams)

    expect(mockResendSend).not.toHaveBeenCalled()
    expect(logger.warn).toHaveBeenCalledWith(
      expect.objectContaining({ op: 'email.skipped', reason: 'daily_quota' }),
      expect.stringContaining('quota'),
    )
  })

  it('log une erreur sans throw si Resend échoue', async () => {
    vi.mocked(checkAndIncrementResendQuota).mockResolvedValue(true)
    mockResendSend.mockResolvedValue({ data: null, error: { message: 'API Error' } })

    await expect(sendInscriptionConfirmation(baseParams)).resolves.toBeUndefined()

    expect(logger.error).toHaveBeenCalledWith(
      expect.objectContaining({ op: 'email.failed' }),
      expect.stringContaining('échec'),
    )
  })
})
