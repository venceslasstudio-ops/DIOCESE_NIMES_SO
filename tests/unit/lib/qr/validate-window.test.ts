import { describe, it, expect } from 'vitest'
import { validateWindow } from '@/lib/qr/validate-window'

describe('validateWindow', () => {
  it('retourne valid quand now est dans la fenêtre', () => {
    const now = new Date()
    const from = new Date(now.getTime() - 3600_000)
    const until = new Date(now.getTime() + 3600_000)
    expect(validateWindow(from, until)).toBe('valid')
  })

  it('retourne too-early quand now est avant validFrom', () => {
    const now = new Date()
    const from = new Date(now.getTime() + 3600_000)
    const until = new Date(now.getTime() + 7200_000)
    expect(validateWindow(from, until)).toBe('too-early')
  })

  it('retourne expired quand now est après validUntil', () => {
    const now = new Date()
    const from = new Date(now.getTime() - 7200_000)
    const until = new Date(now.getTime() - 3600_000)
    expect(validateWindow(from, until)).toBe('expired')
  })

  it('accepte des strings ISO8601', () => {
    const now = new Date()
    const from = new Date(now.getTime() - 1000).toISOString()
    const until = new Date(now.getTime() + 1000).toISOString()
    expect(validateWindow(from, until)).toBe('valid')
  })

  it('retourne expired exactement à la frontière validUntil', () => {
    const now = new Date()
    const from = new Date(now.getTime() - 2000)
    const until = new Date(now.getTime() - 1) // légèrement passé
    expect(validateWindow(from, until)).toBe('expired')
  })
})
