import { describe, it, expect } from 'vitest'

import { normalizeOffice } from '../../../lib/aelf/offices'

describe('normalizeOffice', () => {
  it('ordonne les sections des laudes et attache les antiennes aux psaumes', () => {
    const raw = {
      introduction: '<p>V/ Seigneur, ouvre mes lèvres</p>',
      hymne: { titre: 'Tel un brouillard', auteur: 'CFC', texte: '<p>Texte hymne</p>' },
      antienne_1: '<p>Antienne un</p>',
      psaume_1: { reference: '76', texte: '<p>Psaume un</p>' },
      pericope: { reference: 'Rm 8, 35.37', texte: '<p>Qui nous séparera…</p>' },
      antienne_zacharie: '<p>Ant. Zacharie</p>',
      cantique_zacharie: {
        reference: 'Lc 1',
        titre: 'Cantique de Zacharie',
        texte: '<p>Béni…</p>',
      },
      oraison: '<p>Oraison</p>',
    }

    const sections = normalizeOffice('laudes', raw)
    const ids = sections.map((s) => s.id)

    expect(ids).toEqual([
      'introduction',
      'hymne',
      'psaume_1',
      'pericope',
      'cantique_zacharie',
      'oraison',
    ])

    const psaume = sections.find((s) => s.id === 'psaume_1')
    expect(psaume?.label).toBe('Psaume 76')
    expect(psaume?.antienne).toBe('<p>Antienne un</p>')

    const zacharie = sections.find((s) => s.id === 'cantique_zacharie')
    expect(zacharie?.label).toBe('Cantique de Zacharie')
    expect(zacharie?.antienne).toBe('<p>Ant. Zacharie</p>')

    const hymne = sections.find((s) => s.id === 'hymne')
    expect(hymne?.label).toBe('Tel un brouillard')
  })

  it('ignore les clés vides, nulles ou inconnues sans casser', () => {
    const sections = normalizeOffice('complies', {
      introduction: '',
      hymne: null,
      mystere_inconnu: '<p>?</p>',
      oraison: '<p>Oraison</p>',
      cantique_symeon: { reference: 'Lc 2', texte: '<p>Maintenant, ô Maître…</p>' },
      antienne_symeon: '<p>Sauve-nous</p>',
    })

    expect(sections.map((s) => s.id)).toEqual(['cantique_symeon', 'oraison'])
    expect(sections[0]?.antienne).toBe('<p>Sauve-nous</p>')
  })

  it('gère le magnificat des vêpres', () => {
    const sections = normalizeOffice('vepres', {
      antienne_magnificat: '<p>Mon âme exalte</p>',
      cantique_mariale: { reference: 'Lc 1', texte: '<p>Magnificat…</p>' },
    })

    expect(sections).toHaveLength(1)
    expect(sections[0]?.label).toBe('Magnificat')
    expect(sections[0]?.antienne).toBe('<p>Mon âme exalte</p>')
  })
})
