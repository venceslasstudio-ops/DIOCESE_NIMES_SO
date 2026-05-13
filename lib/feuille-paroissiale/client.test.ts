import { describe, it, expect } from 'vitest'
import { getFeuilleUrl } from './client'

describe('getFeuilleUrl', () => {
  it('retourne une URL sans paramètres optionnels', () => {
    const url = getFeuilleUrl('bethleem')
    expect(url).toBe('/api/feuille/bethleem')
  })

  it('ajoute le paramètre week', () => {
    const url = getFeuilleUrl('bethleem', '2026-W20')
    expect(url).toBe('/api/feuille/bethleem?week=2026-W20')
  })

  it('ajoute le paramètre download', () => {
    const url = getFeuilleUrl('bethleem', undefined, { download: true })
    expect(url).toBe('/api/feuille/bethleem?download=1')
  })

  it('ajoute le paramètre version', () => {
    const url = getFeuilleUrl('bethleem', undefined, { version: 3 })
    expect(url).toBe('/api/feuille/bethleem?version=3')
  })

  it('combine week + download', () => {
    const url = getFeuilleUrl('caissargues', '2026-W01', { download: true })
    expect(url).toBe('/api/feuille/caissargues?week=2026-W01&download=1')
  })

  it('accepte tous les slugs de paroisse', () => {
    const slugs = [
      'bethleem',
      'notre-dame-des-enfants',
      'caissargues',
      'saint-pierre',
      'saint-cesaire',
    ]
    for (const slug of slugs) {
      const url = getFeuilleUrl(slug)
      expect(url).toBe(`/api/feuille/${slug}`)
    }
  })
})
