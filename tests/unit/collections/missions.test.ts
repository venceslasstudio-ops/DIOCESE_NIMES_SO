import { describe, it, expect, vi } from 'vitest'

vi.mock('../../../lib/logger', () => ({
  logger: { info: vi.fn(), error: vi.fn(), warn: vi.fn(), debug: vi.fn() },
}))

import { Missions } from '../../../collections/Missions'

describe('Collection Missions', () => {
  it('a le bon slug', () => {
    expect(Missions.slug).toBe('missions')
  })

  it('a drafts activé', () => {
    expect(Missions.versions).toEqual({ drafts: true, maxPerDoc: 10 })
  })

  it('a les champs requis', () => {
    const fields = Missions.fields.map((f) => (typeof f === 'object' && 'name' in f ? f.name : ''))
    expect(fields).toContain('titre')
    expect(fields).toContain('slug')
    expect(fields).toContain('description')
    expect(fields).toContain('paroisse')
    expect(fields).toContain('categoriemission')
    expect(fields).toContain('competences')
    expect(fields).toContain('urgence')
    expect(fields).toContain('dateDebut')
    expect(fields).toContain('dateFin')
    expect(fields).toContain('nbVolontairesMin')
    expect(fields).toContain('nbVolontairesMax')
    expect(fields).toContain('statut')
    expect(fields).toContain('volontaires')
    expect(fields).toContain('contactNom')
  })

  it('le champ slug est unique et indexé', () => {
    const slugField = Missions.fields.find(
      (f) => typeof f === 'object' && 'name' in f && f.name === 'slug',
    )
    expect(slugField).toBeDefined()
    if (typeof slugField === 'object' && 'unique' in slugField) {
      expect(slugField.unique).toBe(true)
    }
    if (typeof slugField === 'object' && 'index' in slugField) {
      expect(slugField.index).toBe(true)
    }
  })

  it('le champ titre a maxLength 100', () => {
    const titreField = Missions.fields.find(
      (f) => typeof f === 'object' && 'name' in f && f.name === 'titre',
    )
    expect(titreField).toBeDefined()
    if (typeof titreField === 'object' && 'maxLength' in titreField) {
      expect(titreField.maxLength).toBe(100)
    }
  })

  it('le champ statut a les bonnes options', () => {
    const statutField = Missions.fields.find(
      (f) => typeof f === 'object' && 'name' in f && f.name === 'statut',
    )
    expect(statutField).toBeDefined()
    if (
      typeof statutField === 'object' &&
      'options' in statutField &&
      Array.isArray(statutField.options)
    ) {
      const values = statutField.options.map((o: unknown) =>
        typeof o === 'object' && o !== null && 'value' in o ? (o as { value: string }).value : '',
      )
      expect(values).toContain('ouverte')
      expect(values).toContain('pourvue')
      expect(values).toContain('annulee')
      expect(values).toContain('terminee')
    }
  })

  it('le champ urgence a les bonnes options', () => {
    const urgenceField = Missions.fields.find(
      (f) => typeof f === 'object' && 'name' in f && f.name === 'urgence',
    )
    expect(urgenceField).toBeDefined()
    if (
      typeof urgenceField === 'object' &&
      'options' in urgenceField &&
      Array.isArray(urgenceField.options)
    ) {
      const values = urgenceField.options.map((o: unknown) =>
        typeof o === 'object' && o !== null && 'value' in o ? (o as { value: string }).value : '',
      )
      expect(values).toContain('normale')
      expect(values).toContain('urgente')
    }
  })
})
