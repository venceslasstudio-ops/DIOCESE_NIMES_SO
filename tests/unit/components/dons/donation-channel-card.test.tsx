import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'

import { DonationChannelCard } from '../../../../components/dons/donation-channel-card'
import type { DonationChannel } from '../../../../lib/dons/schema'

const MOCK_CANAL: DonationChannel = {
  slug: 'denier',
  titre: 'Denier',
  sousTitre: 'Soutien régulier',
  icone: 'wallet',
  resume: 'Le denier soutient la mission.',
  montantSuggere: '8 € / mois',
  redirection: {
    label: 'Faire un don',
    url: 'https://donnons-gard-catholique.fr',
    openInNewTab: true,
    rel: 'noopener noreferrer',
  },
  deductionFiscale: { eligible: true, pourcentage: 66, texte: '66 % déductible' },
  transparence: '100 % reversé',
}

const MOCK_URGENCE: DonationChannel = {
  slug: 'urgence-caritative',
  titre: 'Urgence',
  sousTitre: 'Soutien immédiat',
  icone: 'sos',
  resume: 'Soutien rapide.',
  redirection: {
    label: 'Contacter',
    url: 'https://nimes-catholique.fr',
    openInNewTab: true,
    rel: 'noopener noreferrer',
  },
  deductionFiscale: { eligible: true, pourcentage: 66, texte: '66 % déductible' },
  transparence: '100 % reversé',
}

describe('DonationChannelCard', () => {
  let plausibleSpy: ReturnType<typeof vi.fn>

  beforeEach(() => {
    plausibleSpy = vi.fn()
    vi.stubGlobal('plausible', plausibleSpy)
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('rend le titre et sous-titre', () => {
    render(<DonationChannelCard canal={MOCK_CANAL} />)
    expect(screen.getByRole('heading', { name: 'Denier' })).toBeInTheDocument()
    expect(screen.getByText('Soutien régulier')).toBeInTheDocument()
  })

  it('affiche le montant suggéré', () => {
    render(<DonationChannelCard canal={MOCK_CANAL} />)
    expect(screen.getByText('8 € / mois')).toBeInTheDocument()
  })

  it('affiche le badge déduction fiscale verte si éligible', () => {
    render(<DonationChannelCard canal={MOCK_CANAL} />)
    const badge = screen.getByText('66 % déductible')
    expect(badge).toBeInTheDocument()
  })

  it('affiche le badge gris si non éligible', () => {
    const nonEligible: DonationChannel = {
      ...MOCK_CANAL,
      slug: 'quete-en-ligne',
      icone: 'heart',
      deductionFiscale: { eligible: false, pourcentage: 0, texte: 'Non déductible' },
    }
    render(<DonationChannelCard canal={nonEligible} />)
    expect(screen.getByText('Non déductible')).toBeInTheDocument()
  })

  it('a un aria-label correct sur le CTA', () => {
    render(<DonationChannelCard canal={MOCK_CANAL} />)
    const ctas = screen.getAllByRole('link', { name: /Faire un don/ })
    const cta = ctas[ctas.length - 1]
    expect(cta).toHaveAttribute('target', '_blank')
    expect(cta).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('affiche le ruban urgence pour urgence-caritative', () => {
    render(<DonationChannelCard canal={MOCK_URGENCE} />)
    expect(screen.getByTestId('urgence-badge')).toBeInTheDocument()
  })
})
