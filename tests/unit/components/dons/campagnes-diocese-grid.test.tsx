import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'

import { CampagnesDioceseGrid } from '../../../../components/dons/campagnes-diocese-grid'

const baseCampagne = {
  id: 'camp-1',
  titre: 'Collecte séminaristes',
  slug: 'collecte-seminaristes',
  resume: 'Soutenez la formation des prêtres.',
  urlOfficielle: 'https://donnons-gard-catholique.fr/seminaristes',
  categorie: 'mission',
  priorite: 2,
}

describe('components/dons/campagnes-diocese-grid', () => {
  it('renders nothing when campagnes is empty', () => {
    const { container } = render(<CampagnesDioceseGrid campagnes={[]} lastFetchedAt={null} />)
    expect(container.firstChild).toBeNull()
  })

  it('renders campagnes list with headings and links', () => {
    render(
      <CampagnesDioceseGrid
        campagnes={[baseCampagne]}
        lastFetchedAt={new Date(Date.now() - 2 * 60 * 60 * 1000)}
      />,
    )

    expect(
      screen.getByRole('heading', { name: /Campagnes diocésaines en cours/i }),
    ).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Collecte séminaristes' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Soutenir — Collecte séminaristes/i })).toHaveAttribute(
      'href',
      'https://donnons-gard-catholique.fr/seminaristes',
    )
    expect(screen.getByText('Mission')).toBeInTheDocument()
  })

  it('shows stale badge when lastFetchedAt > 24h', () => {
    const stale = new Date(Date.now() - 25 * 60 * 60 * 1000)
    render(<CampagnesDioceseGrid campagnes={[baseCampagne]} lastFetchedAt={stale} />)

    expect(screen.getByText(/il y a 1 j/)).toBeInTheDocument()
  })

  it('shows very stale warning when lastFetchedAt > 48h', () => {
    const veryStale = new Date(Date.now() - 50 * 60 * 60 * 1000)
    render(<CampagnesDioceseGrid campagnes={[baseCampagne]} lastFetchedAt={veryStale} />)

    expect(screen.getByText(/Dernière mise à jour il y a 2 j/)).toBeInTheDocument()
  })

  it('renders montant cible badge when present', () => {
    render(
      <CampagnesDioceseGrid
        campagnes={[{ ...baseCampagne, montantCible: 15000 }]}
        lastFetchedAt={new Date()}
      />,
    )

    expect(screen.getByText(/Objectif : 15 000 €/)).toBeInTheDocument()
  })
})
