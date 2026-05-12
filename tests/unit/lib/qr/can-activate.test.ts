import { describe, it, expect } from 'vitest'
import { canActivate } from '@/lib/qr/can-activate'

describe('canActivate', () => {
  const baseQr = {
    code: 'abc123',
    validFrom: new Date(Date.now() - 3600_000).toISOString(),
    validUntil: new Date(Date.now() + 3600_000).toISOString(),
    maxUses: 100,
    usedCount: 0,
    revoked: false,
  }

  it('retourne ok:true pour un QR valide', () => {
    const result = canActivate(baseQr)
    expect(result.ok).toBe(true)
  })

  it('retourne 404 pour un QR null', () => {
    const result = canActivate(null)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.status).toBe(404)
  })

  it('retourne 410 pour un QR révoqué', () => {
    const result = canActivate({ ...baseQr, revoked: true })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.status).toBe(410)
  })

  it('retourne 425 pour un QR trop tôt', () => {
    const result = canActivate({
      ...baseQr,
      validFrom: new Date(Date.now() + 3600_000).toISOString(),
    })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.status).toBe(425)
  })

  it('retourne 410 pour un QR expiré', () => {
    const result = canActivate({
      ...baseQr,
      validUntil: new Date(Date.now() - 3600_000).toISOString(),
    })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.status).toBe(410)
  })

  it('retourne 429 quand usedCount >= maxUses', () => {
    const result = canActivate({ ...baseQr, usedCount: 100, maxUses: 100 })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.status).toBe(429)
  })

  it('retourne 429 quand usedCount > maxUses', () => {
    const result = canActivate({ ...baseQr, usedCount: 101, maxUses: 100 })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.status).toBe(429)
  })

  it('accepte usedCount < maxUses', () => {
    const result = canActivate({ ...baseQr, usedCount: 99, maxUses: 100 })
    expect(result.ok).toBe(true)
  })
})
