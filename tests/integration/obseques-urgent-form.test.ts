import { describe, expect, it, vi, beforeEach } from 'vitest'

vi.mock('@/lib/rate-limit/kv', () => ({
  checkKVRateLimit: vi.fn(),
}))

vi.mock('@/lib/veille-obseques/get-contact', () => ({
  getVeilleObsequesContact: vi.fn(),
}))

vi.mock('@/lib/veille-obseques/send-urgent-email', () => ({
  sendUrgentEmail: vi.fn(),
}))

vi.mock('@/lib/logger', () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    child: vi.fn().mockReturnThis(),
  },
}))

import { POST } from '@/app/api/veille-obseques/contact/route'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'
import { getVeilleObsequesContact } from '@/lib/veille-obseques/get-contact'
import { sendUrgentEmail } from '@/lib/veille-obseques/send-urgent-email'

function makeFormRequest(formData: Record<string, string>) {
  const body = new FormData()
  for (const [k, v] of Object.entries(formData)) {
    body.append(k, v)
  }
  return new Request('http://localhost/api/veille-obseques/contact', {
    method: 'POST',
    body,
    headers: { 'x-forwarded-for': '1.2.3.4' },
  })
}

describe('/api/veille-obseques/contact', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(checkKVRateLimit).mockResolvedValue({
      allowed: true,
      retryAfterSeconds: 0,
      remaining: 2,
    })
    vi.mocked(getVeilleObsequesContact).mockResolvedValue({
      phoneE164: '+33608938107',
      phoneDisplay: '06 08 93 81 07',
      email: 'test@example.com',
    })
    vi.mocked(sendUrgentEmail).mockResolvedValue({ id: 'email-id-123' })
  })

  it('redirects 303 on valid form submission', async () => {
    const req = makeFormRequest({
      nom: 'Marie Dupont',
      telephone: '06 08 93 81 07',
      message: "Besoin d'aide urgente",
    })
    const res = await POST(req)
    expect(res.status).toBe(303)
    expect(res.headers.get('location')).toContain('/veille-obseques?submitted=1')
    expect(sendUrgentEmail).toHaveBeenCalledWith(
      expect.objectContaining({ nom: 'Marie Dupont', telephone: '06 08 93 81 07' }),
      'test@example.com',
    )
  })

  it('redirects 303 with error on missing fields', async () => {
    const req = makeFormRequest({ nom: 'A' })
    const res = await POST(req)
    expect(res.status).toBe(303)
    expect(res.headers.get('location')).toContain('/veille-obseques?error=')
  })

  it('redirects 303 success on honeypot filled (silent reject)', async () => {
    const req = makeFormRequest({
      nom: 'Spam Bot',
      telephone: '06 00 00 00 00',
      _website: 'spam.com',
    })
    const res = await POST(req)
    expect(res.status).toBe(303)
    expect(res.headers.get('location')).toContain('/veille-obseques?submitted=1')
    expect(sendUrgentEmail).not.toHaveBeenCalled()
  })

  it('redirects 303 with rate_limit error when rate limited', async () => {
    vi.mocked(checkKVRateLimit).mockResolvedValue({
      allowed: false,
      retryAfterSeconds: 300,
      remaining: 0,
    })
    const req = makeFormRequest({
      nom: 'Test',
      telephone: '06 00 00 00 00',
    })
    const res = await POST(req)
    expect(res.status).toBe(303)
    expect(res.headers.get('location')).toContain('/veille-obseques?error=rate_limit')
  })

  it('redirects 303 with email_failed error when email fails', async () => {
    vi.mocked(sendUrgentEmail).mockRejectedValue(new Error('SMTP error'))
    const req = makeFormRequest({
      nom: 'Test',
      telephone: '06 00 00 00 00',
    })
    const res = await POST(req)
    expect(res.status).toBe(303)
    expect(res.headers.get('location')).toContain('/veille-obseques?error=email_failed')
  })
})
