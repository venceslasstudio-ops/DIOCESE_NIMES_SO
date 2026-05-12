import { describe, it, expect } from 'vitest'
import { checkEmailFraud, anonymizeIp, checkIpBurst } from '@/lib/qr/anti-fraud'

describe('checkEmailFraud', () => {
  it('flag un domaine jetable', () => {
    const result = checkEmailFraud('test@yopmail.com')
    expect(result.flagged).toBe(true)
    expect(result.reason).toContain('yopmail')
  })

  it('flag un email avec chiffres random', () => {
    const result = checkEmailFraud('john1234@example.com')
    expect(result.flagged).toBe(true)
  })

  it('accepte un email normal', () => {
    const result = checkEmailFraud('jean.dupont@gmail.com')
    expect(result.flagged).toBe(false)
  })

  it('accepte un email avec quelques chiffres', () => {
    const result = checkEmailFraud('john12@example.com')
    expect(result.flagged).toBe(false)
  })
})

describe('anonymizeIp', () => {
  it('masque le dernier octet IPv4', () => {
    expect(anonymizeIp('192.168.1.42')).toBe('192.168.1.0')
  })

  it('trunc IPv6', () => {
    expect(anonymizeIp('2001:0db8:85a3:0000:0000:8a2e:0370:7334')).toContain('::')
  })
})

describe('checkIpBurst', () => {
  const now = new Date().toISOString()
  const recent = new Date(Date.now() - 5 * 60_000).toISOString() // 5 min ago
  const old = new Date(Date.now() - 20 * 60_000).toISOString() // 20 min ago

  it('ne flag pas sans usages récents', () => {
    const usages = [
      { ip: '192.168.1.10', usedAt: old },
      { ip: '192.168.2.10', usedAt: old },
    ]
    const result = checkIpBurst(usages, '192.168.1.50')
    expect(result.flagged).toBe(false)
  })

  it('flag quand > 50% viennent de la même /24', () => {
    const usages = [
      { ip: '192.168.1.10', usedAt: recent },
      { ip: '192.168.1.11', usedAt: recent },
      { ip: '192.168.1.12', usedAt: recent },
      { ip: '192.168.2.10', usedAt: recent },
    ]
    const result = checkIpBurst(usages, '192.168.1.50')
    expect(result.flagged).toBe(true)
  })

  it('ne flag pas si moins de 3 usages burst', () => {
    const usages = [
      { ip: '192.168.1.10', usedAt: recent },
      { ip: '192.168.1.11', usedAt: recent },
    ]
    const result = checkIpBurst(usages, '192.168.1.50')
    expect(result.flagged).toBe(false)
  })
})
