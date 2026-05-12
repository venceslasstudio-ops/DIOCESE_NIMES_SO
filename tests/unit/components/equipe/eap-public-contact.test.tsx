import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'

import { EapPublicContact } from '@/components/equipe/eap-public-contact'
import type { PublicProfileUser } from '@/lib/equipe/get-by-slug'

function buildUser(overrides: Partial<PublicProfileUser> = {}): PublicProfileUser {
  return {
    id: 1,
    nom: 'Père Jean Dupont',
    slug: 'pere-jean-dupont',
    publicProfile: true,
    role: 'pretre',
    categoriePastorale: 'pretre',
    ...overrides,
  } as PublicProfileUser
}

describe('EapPublicContact', () => {
  it('shows priest variant with mailto paroisse email', () => {
    const user = buildUser({
      paroisse: {
        id: 1,
        slug: 'bethleem',
        nom: 'Bethléem',
        email: 'bethleem@paroisse.fr',
        telephone: '04 66 00 00 01',
      },
    })
    render(<EapPublicContact user={user} />)

    expect(screen.getByText('Joindre Jean via sa paroisse')).toBeInTheDocument()
    const mailLink = screen.getByRole('link', { name: /Joindre/i })
    expect(mailLink).toHaveAttribute('href', 'mailto:bethleem@paroisse.fr')

    expect(screen.getByText('Téléphone paroisse — 04 66 00 00 01')).toBeInTheDocument()
    const telLink = screen.getByRole('link', { name: /Téléphone/i })
    expect(telLink).toHaveAttribute('href', 'tel:0466000001')
  })

  it('shows EAP variant with subject prefilled', () => {
    const user = buildUser({
      nom: 'Marie Martin',
      role: 'contributeur',
      categoriePastorale: 'eap',
      paroisse: { id: 1, slug: 'bethleem', nom: 'Bethléem', email: 'bethleem@paroisse.fr' },
    })
    render(<EapPublicContact user={user} />)

    expect(screen.getByText("Écrire à l'équipe pastorale")).toBeInTheDocument()
    const mailLink = screen.getByRole('link', { name: /Écrire/i })
    expect(mailLink).toHaveAttribute('href', expect.stringContaining('mailto:bethleem@paroisse.fr'))
    expect(mailLink).toHaveAttribute('href', expect.stringContaining('Demande%20pour%20Marie'))
  })

  it('returns null when no contact info available', () => {
    const user = buildUser({ paroisse: { id: 1, slug: 'bethleem', nom: 'Bethléem' } })
    const { container } = render(<EapPublicContact user={user} />)
    expect(container.firstChild).toBeNull()
  })
})
