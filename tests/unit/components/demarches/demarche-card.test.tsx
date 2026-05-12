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
  it('rend le titre, sous-titre et délai indicatif', () => {
    render(<DemarcheCard demarche={baseDemarche} />)
    expect(screen.getByRole('heading', { name: 'Baptême' })).toBeInTheDocument()
    expect(screen.getByText('Demander le baptême')).toBeInTheDocument()
    expect(screen.getByText('Prévoir 3 à 6 mois')).toBeInTheDocument()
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

  it('a un aria-label descriptif incluant titre, sous-titre et délai', () => {
    render(<DemarcheCard demarche={baseDemarche} />)
    const link = screen.getByRole('link')
    expect(link.getAttribute('aria-label')).toBe(
      'Démarche : Baptême. Demander le baptême. Délai typique Prévoir 3 à 6 mois.',
    )
  })

  it('affiche le badge urgence + tel pour une démarche urgent', () => {
    render(
      <DemarcheCard
        demarche={{ ...baseDemarche, slug: 'obseques', urgence: 'urgent', titre: 'Obsèques' }}
        urgencyPhone="06 08 93 81 07"
      />,
    )
    expect(screen.getByText(/Urgence — 06 08 93 81 07/)).toBeInTheDocument()
  })

  it('liste les audiences sous forme de chips', () => {
    render(<DemarcheCard demarche={baseDemarche} />)
    const list = screen.getByLabelText('Audience')
    expect(list).toBeInTheDocument()
    const items = list.querySelectorAll('li')
    expect(items).toHaveLength(2)
    expect(items[0]).toHaveTextContent('Enfant')
    expect(items[1]).toHaveTextContent('Adulte')
  })

  it('encode correctement un slug paroisse contenant des tirets', () => {
    render(<DemarcheCard demarche={baseDemarche} paroisseSlug="notre-dame-des-enfants" />)
    const link = screen.getByRole('link')
    expect(link).toHaveAttribute('href', '/demarches/bapteme?paroisse=notre-dame-des-enfants')
  })
})
