import { afterEach, describe, it, expect, vi } from 'vitest'
import { cleanup, render, screen, fireEvent } from '@testing-library/react'

import { EquipeCard } from '@/components/equipe/equipe-card'
import type { TeamMember } from '@/lib/equipe/get-all-team-members'

vi.mock('next/link', () => ({
  default: vi.fn(({ children, href, onClick, ...rest }: Record<string, unknown>) => (
    <a href={href as string} onClick={onClick as React.MouseEventHandler} {...rest}>
      {children as React.ReactNode}
    </a>
  )),
}))

vi.mock('next/image', () => ({
  default: vi.fn(({ src, alt, ...rest }: Record<string, unknown>) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src as string} alt={alt as string} {...rest} />
  )),
}))

function buildMember(overrides: Partial<TeamMember> = {}): TeamMember {
  return {
    id: 1,
    nom: 'Père Jean Dupont',
    slug: 'pere-jean-dupont',
    jobTitle: 'Curé de Bethléem',
    photoUrl: null,
    photoSaintSlug: null,
    categoriePastorale: 'pretre',
    ordreAffichage: 10,
    paroisse: { id: 1, slug: 'bethleem', nom: 'Bethléem' },
    paroissesAffichagePublic: null,
    ...overrides,
  }
}

describe('EquipeCard', () => {
  afterEach(() => {
    cleanup()
  })

  it('renders name and job title', () => {
    render(<EquipeCard member={buildMember()} />)
    expect(screen.getByText('Père Jean Dupont')).toBeInTheDocument()
    expect(screen.getByText('Curé de Bethléem')).toBeInTheDocument()
  })

  it('renders parish chip with link', () => {
    render(<EquipeCard member={buildMember()} />)
    const chip = screen.getByLabelText(/Voir la paroisse/i)
    expect(chip).toHaveAttribute('href', '/paroisses/bethleem')
  })

  it('shows +N others when multiple parishes', () => {
    render(
      <EquipeCard
        member={buildMember({
          paroissesAffichagePublic: [
            { id: 1, slug: 'bethleem', nom: 'Bethléem' },
            { id: 2, slug: 'saint-pierre', nom: 'Saint-Pierre' },
            { id: 3, slug: 'nd-esperance', nom: 'N.D. Espérance' },
          ],
        })}
      />,
    )
    expect(screen.getByText('+ 2 autres')).toBeInTheDocument()
  })

  it('card link points to profile', () => {
    render(<EquipeCard member={buildMember()} />)
    const link = screen.getByLabelText(/Voir le profil de/i)
    expect(link).toHaveAttribute('href', '/equipe/pere-jean-dupont')
  })

  it('parish chip click stops propagation', () => {
    const parentClick = vi.fn()
    render(
      <button type="button" onClick={parentClick} data-testid="parent">
        <EquipeCard member={buildMember()} />
      </button>,
    )
    const chip = screen.getByLabelText(/Voir la paroisse/i)
    fireEvent.click(chip)
    expect(parentClick).not.toHaveBeenCalled()
  })
})
