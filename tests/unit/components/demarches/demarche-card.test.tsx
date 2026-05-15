import { afterEach, describe, it, expect, vi } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'

afterEach(cleanup)

vi.mock('next/link', () => ({
  default: ({ children, href, ...props }: { children: React.ReactNode; href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}))

import { DemarcheCard } from '@/components/demarches/demarche-card'
import type { Demarche } from '@/lib/demarches/schema'

const baseDemarche: Pick<
  Demarche,
  'slug' | 'titre' | 'sousTitre' | 'icone' | 'audience' | 'urgence' | 'delaiTypique'
> = {
  slug: 'bapteme',
  titre: 'Baptême',
  sousTitre: 'Demander le baptême',
  icone: 'water',
  audience: ['enfant', 'adulte'],
  urgence: 'standard',
  delaiTypique: 'Prévoir 3 à 6 mois',
}

describe('<DemarcheCard>', () => {
  it('rend le titre et le sous-titre', () => {
    render(<DemarcheCard demarche={baseDemarche} />)
    expect(screen.getByText('Baptême')).toBeInTheDocument()
    expect(screen.getByText('Demander le baptême')).toBeInTheDocument()
  })

  it('construit le lien vers /demarches/<slug> sans paroisse si non passée', () => {
    render(<DemarcheCard demarche={baseDemarche} />)
    const link = screen.getByRole('link')
    expect(link).toHaveAttribute('href', '/demarches/bapteme')
  })

  it('propage le query param paroisse si fourni', () => {
    render(<DemarcheCard demarche={baseDemarche} paroisseSlug="bethleem" />)
    const link = screen.getByRole('link')
    expect(link).toHaveAttribute('href', '/demarches/bapteme?paroisse=bethleem')
  })

  it('a un aria-label descriptif incluant titre et sous-titre', () => {
    render(<DemarcheCard demarche={baseDemarche} />)
    const link = screen.getByRole('link')
    expect(link.getAttribute('aria-label')).toBe('Démarche : Baptême. Demander le baptême.')
  })

  it('affiche le badge Urgent pour une démarche urgent', () => {
    render(
      <DemarcheCard
        demarche={{ ...baseDemarche, slug: 'obseques', urgence: 'urgent', titre: 'Obsèques' }}
        urgencyPhone="06 08 93 81 07"
      />,
    )
    expect(screen.getByText('Urgent')).toBeInTheDocument()
  })

  it('affiche le label audience joint', () => {
    render(<DemarcheCard demarche={baseDemarche} />)
    // Canvas redesign: audience now displays as a single uppercase label
    // (e.g. "Tous âges, Adultes") instead of a chip list.
    expect(screen.getByText(/Tous âges/)).toBeInTheDocument()
  })

  it('encode correctement un slug paroisse contenant des tirets', () => {
    render(<DemarcheCard demarche={baseDemarche} paroisseSlug="notre-dame-des-enfants" />)
    const link = screen.getByRole('link')
    expect(link).toHaveAttribute('href', '/demarches/bapteme?paroisse=notre-dame-des-enfants')
  })
})
