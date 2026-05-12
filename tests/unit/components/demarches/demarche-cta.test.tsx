import { afterEach, describe, it, expect, vi } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'

afterEach(cleanup)

vi.mock('../../../../lib/analytics/plausible', () => ({
  trackEvent: vi.fn(),
}))

import { DemarcheCta } from '@/components/demarches/demarche-cta'

describe('<DemarcheCta>', () => {
  it('variant pretre sans paroisse affiche le prompt de sélection', () => {
    render(
      <DemarcheCta
        demarcheSlug="bapteme"
        demarcheTitre="Baptême"
        quiContacter="pretre"
        paroisse={null}
      />,
    )
    expect(
      screen.getByText(/Choisis d'abord une paroisse pour voir les contacts/),
    ).toBeInTheDocument()
  })

  it('variant pretre avec paroisse affiche mailto et tel', () => {
    render(
      <DemarcheCta
        demarcheSlug="bapteme"
        demarcheTitre="Baptême"
        quiContacter="pretre"
        paroisse={{ nom: 'Bethléem', telephone: '04 66 12 34 56', email: 'contact@bethleem.fr' }}
      />,
    )
    const mailtoLink = screen.getByRole('link', { name: /Contacter le prêtre de Bethléem/ })
    expect(mailtoLink).toHaveAttribute(
      'href',
      'mailto:contact@bethleem.fr?subject=Demande%20%E2%80%94%20Bapt%C3%AAme',
    )
    const telLink = screen.getByRole('link', { name: /Téléphoner/ })
    expect(telLink).toHaveAttribute('href', 'tel:0466123456')
  })

  it('variant eap avec paroisse affiche mailto vers équipe pastorale', () => {
    render(
      <DemarcheCta
        demarcheSlug="premiere-communion"
        demarcheTitre="Première communion"
        quiContacter="eap"
        paroisse={{ nom: 'Bethléem', telephone: '04 66 12 34 56', email: 'eap@bethleem.fr' }}
      />,
    )
    const link = screen.getByRole('link', { name: /Écrire à l'équipe pastorale/ })
    expect(link).toHaveAttribute(
      'href',
      'mailto:eap@bethleem.fr?subject=Demande%20%E2%80%94%20Premi%C3%A8re%20communion',
    )
  })

  it('variant eap sans paroisse affiche le prompt de sélection', () => {
    render(
      <DemarcheCta
        demarcheSlug="premiere-communion"
        demarcheTitre="Première communion"
        quiContacter="eap"
        paroisse={null}
      />,
    )
    expect(
      screen.getByText(/Choisis d'abord une paroisse pour voir les contacts/),
    ).toBeInTheDocument()
  })

  it('variant permanence avec paroisse affiche tel et mailto secondaire', () => {
    render(
      <DemarcheCta
        demarcheSlug="premiere-fois"
        demarcheTitre="Première fois à l'église"
        quiContacter="permanence"
        paroisse={{ nom: 'Bethléem', telephone: '04 66 12 34 56', email: 'permanence@bethleem.fr' }}
      />,
    )
    const telLink = screen.getByRole('link', { name: /Appeler la permanence/ })
    expect(telLink).toHaveAttribute('href', 'tel:0466123456')
    const mailtoLink = screen.getByRole('link', { name: /Écrire/ })
    expect(mailtoLink).toHaveAttribute(
      'href',
      'mailto:permanence@bethleem.fr?subject=Demande%20de%20contact',
    )
  })

  it('variant permanence sans paroisse affiche le prompt de sélection', () => {
    render(
      <DemarcheCta
        demarcheSlug="premiere-fois"
        demarcheTitre="Première fois à l'église"
        quiContacter="permanence"
        paroisse={null}
      />,
    )
    expect(
      screen.getByText(/Choisis d'abord une paroisse pour voir les contacts/),
    ).toBeInTheDocument()
  })

  it('variant urgence-obseques affiche le gros bouton rouge', () => {
    render(
      <DemarcheCta
        demarcheSlug="obseques"
        demarcheTitre="Obsèques"
        quiContacter="urgence-obseques"
        paroisse={{ nom: 'Bethléem', telephone: '04 66 12 34 56', email: 'contact@bethleem.fr' }}
      />,
    )
    const urgentLink = screen.getByRole('link', { name: /Appeler le 06 08 93 81 07/ })
    expect(urgentLink).toHaveAttribute('href', 'tel:0608938107')
    expect(urgentLink.className).toContain('bg-red-600')
  })

  it('variant urgence-obseques sans paroisse affiche quand même le bouton urgence', () => {
    render(
      <DemarcheCta
        demarcheSlug="obseques"
        demarcheTitre="Obsèques"
        quiContacter="urgence-obseques"
        paroisse={null}
      />,
    )
    expect(screen.getByRole('link', { name: /Appeler le 06 08 93 81 07/ })).toBeInTheDocument()
  })

  it('encode correctement le subject mailto avec caractères spéciaux', () => {
    render(
      <DemarcheCta
        demarcheSlug="mariage"
        demarcheTitre="Mariage"
        quiContacter="pretre"
        paroisse={{ nom: 'Saint-Pierre', telephone: '04 66 99 99 99', email: 'cure@stpierre.fr' }}
      />,
    )
    const link = screen.getByRole('link', { name: /Contacter le prêtre de Saint-Pierre/ })
    expect(link.getAttribute('href')).toContain('subject=')
    expect(link.getAttribute('href')).not.toContain(' ')
  })
})
