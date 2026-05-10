import { describe, it, expect } from 'vitest'
import { render } from '@react-email/render'

import InscriptionEvenementEmail from '@/lib/email/templates/inscription-evenement'

describe('InscriptionEvenementEmail', () => {
  const baseProps = {
    userName: 'Marie Dupont',
    evenementTitre: 'Messe dominicale',
    evenementSlug: 'messe-dominicale-15-juin',
    evenementDateDebut: '2026-06-15T10:00:00',
    evenementLieu: 'Église Saint-Pierre',
    adultes: 2,
    enfants: 1,
    paroisseNom: 'Paroisse Saint-Pierre',
    cancelLink: 'https://example.com/api/inscription/cancel/test-token',
    baseUrl: 'https://example.com',
    logoUrl: 'https://example.com/logo.png',
  }

  it('rend un HTML non vide', async () => {
    const html = await render(InscriptionEvenementEmail(baseProps))
    expect(html).toBeTruthy()
    expect(html.length).toBeGreaterThan(0)
  })

  it('contient le titre de l\'événement', async () => {
    const html = await render(InscriptionEvenementEmail(baseProps))
    expect(html).toContain('Messe dominicale')
  })

  it('contient le lien d\'annulation', async () => {
    const html = await render(InscriptionEvenementEmail(baseProps))
    expect(html).toContain('test-token')
  })

  it('formate la date en français', async () => {
    const html = await render(InscriptionEvenementEmail(baseProps))
    expect(html).toContain('15')
    expect(html).toContain('2026')
    expect(html).toContain('10h00')
  })

  it('affiche le nombre d\'adultes et d\'enfants', async () => {
    const html = await render(InscriptionEvenementEmail(baseProps))
    // React Email insère des commentaires HTML entre les interpolations
    expect(html).toMatch(/2[\s\S]*?adulte/)
    expect(html).toContain('1 enfant')
  })

  it('affiche correctement le singulier adulte', async () => {
    const props = { ...baseProps, adultes: 1, enfants: 0 }
    const html = await render(InscriptionEvenementEmail(props))
    expect(html).toMatch(/1[\s\S]*?adulte/)
    expect(html).not.toMatch(/1[\s\S]*?adultes/)
  })

  it('affiche le lieu si présent', async () => {
    const html = await render(InscriptionEvenementEmail(baseProps))
    expect(html).toContain('Église Saint-Pierre')
  })

  it('affiche le bouton Voir l\'événement', async () => {
    const html = await render(InscriptionEvenementEmail(baseProps))
    expect(html).toMatch(/Voir l/)
  })

  it('affiche le bouton Annuler mon inscription', async () => {
    const html = await render(InscriptionEvenementEmail(baseProps))
    expect(html).toContain('Annuler mon inscription')
    expect(html).toContain('test-token')
  })

  it('affiche le logo paroisse si logoUrl est fourni', async () => {
    const html = await render(InscriptionEvenementEmail(baseProps))
    expect(html).toContain('https://example.com/logo.png')
  })

  it('n\'affiche pas le logo si logoUrl est absent', async () => {
    const props = { ...baseProps, logoUrl: null }
    const html = await render(InscriptionEvenementEmail(props))
    expect(html).not.toContain('https://example.com/logo.png')
  })

  it('génère un texte plain-text fallback', async () => {
    const text = await render(InscriptionEvenementEmail(baseProps), {
      plainText: true,
    })
    // Le plain-text upper-case les titres (comportement React Email)
    expect(text).toMatch(/MESSE DOMINICALE/)
    expect(text).toContain('Marie Dupont')
    expect(text).toContain('test-token')
  })
})
