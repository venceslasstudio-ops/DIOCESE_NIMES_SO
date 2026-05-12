import { describe, it, expect, vi } from 'vitest'

import { signDeletionToken, verifyDeletionToken } from '@/lib/account/deletion-token'

const SECRET = 'test-secret-32-chars-long!!'

describe('deletion-token', () => {
  it('signs and verifies a valid token', async () => {
    const token = await signDeletionToken('42', 'test@example.com', SECRET)
    expect(token).toBeTruthy()
    expect(token.split('.')).toHaveLength(3)

    const payload = await verifyDeletionToken(token, SECRET)
    expect(payload.userId).toBe('42')
    expect(payload.email).toBe('test@example.com')
  })

  it('rejects tampered token', async () => {
    const token = await signDeletionToken('42', 'test@example.com', SECRET)
    const tampered = token.slice(0, -5) + 'xxxxx'
    await expect(verifyDeletionToken(tampered, SECRET)).rejects.toThrow()
  })

  it('rejects wrong secret', async () => {
    const token = await signDeletionToken('42', 'test@example.com', SECRET)
    await expect(verifyDeletionToken(token, 'wrong-secret-32-chars-long!')).rejects.toThrow()
  })

  it('rejects expired token', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2000-01-01T00:00:00Z'))
    const token = await signDeletionToken('42', 'test@example.com', SECRET)
    // Avancer de 25h
    vi.setSystemTime(new Date('2000-01-02T01:00:00Z'))
    await expect(verifyDeletionToken(token, SECRET)).rejects.toThrow('expired')
    vi.useRealTimers()
  })
})
