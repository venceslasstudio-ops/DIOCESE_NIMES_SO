import { describe, it, expect, vi, afterEach } from 'vitest'

import { formatDateRelative } from '@/lib/vie-paroisse/format-date'

afterEach(() => vi.restoreAllMocks())

describe('formatDateRelative', () => {
  const fixedNow = new Date('2026-05-08T12:00:00.000Z')

  it("retourne \"aujourd'hui\" pour une date du même jour", () => {
    vi.setSystemTime(fixedNow)
    expect(formatDateRelative('2026-05-08T08:00:00.000Z')).toBe("aujourd'hui")
  })

  it('retourne une formulation relative pour hier', () => {
    vi.setSystemTime(fixedNow)
    const result = formatDateRelative('2026-05-07T12:00:00.000Z')
    expect(result).toMatch(/hier|il y a 1 jour/)
  })

  it('retourne une formulation relative pour il y a 3 jours', () => {
    vi.setSystemTime(fixedNow)
    const result = formatDateRelative('2026-05-05T12:00:00.000Z')
    expect(result).toMatch(/il y a 3 jours/)
  })

  it('retourne une date longue pour plus de 7 jours', () => {
    vi.setSystemTime(fixedNow)
    const result = formatDateRelative('2026-04-28T12:00:00.000Z')
    expect(result).toMatch(/avril|28/)
  })

  it('retourne une date longue pour une date ancienne', () => {
    vi.setSystemTime(fixedNow)
    const result = formatDateRelative('2025-01-15T00:00:00.000Z')
    expect(result).toMatch(/janvier|2025|15/)
  })

  it('retourne la date complète pour une date future (pas de relatif confusant)', () => {
    vi.setSystemTime(fixedNow)
    const result = formatDateRelative('2026-05-15T12:00:00.000Z')
    expect(result).toMatch(/mai|15/)
    expect(result).not.toMatch(/demain|dans/)
  })

  it('retourne la chaîne brute si la date est invalide', () => {
    const result = formatDateRelative('not-a-date')
    expect(result).toBe('not-a-date')
  })

  it('retourne la chaîne brute si la date est vide', () => {
    const result = formatDateRelative('')
    expect(result).toBe('')
  })
})
