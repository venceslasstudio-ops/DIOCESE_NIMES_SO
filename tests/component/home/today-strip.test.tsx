import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { TodayLiturgicalStrip } from '../../../components/home/today-strip'

vi.mock('../../../lib/aelf/client', () => ({
  AelfClient: vi.fn().mockImplementation(() => ({
    getLecturesDuJour: vi.fn(() =>
      Promise.resolve({
        informations: {
          couleur: '#c9a84c',
          fete: 'Saint Pierre',
          jour_liturgique_nom: null,
        },
        messes: [
          {
            lectures: [{ contenu: 'Premier jour du premier mois...' }],
          },
        ],
      }),
    ),
  })),
}))

const mockIntention = {
  texte: 'Prions pour la paix.',
  anonyme: false,
  prenom: 'Marie',
}

describe('TodayLiturgicalStrip', () => {
  it('renders saint + liturgical color dot', async () => {
    render(await TodayLiturgicalStrip({ intention: mockIntention }))

    expect(screen.getByText('Saint Pierre')).toBeInTheDocument()
    expect(screen.getByText(/Intention du jour/i)).toBeInTheDocument()
    expect(screen.getByText(/Lectures du jour/i)).toBeInTheDocument()
  })

  it('fallbacks gracefully when AELF is unavailable', async () => {
    vi.doMock('../../../lib/aelf/client', () => ({
      AelfClient: vi.fn().mockImplementation(() => ({
        getLecturesDuJour: vi.fn(() =>
          Promise.resolve({ fallbackIframeUrl: 'https://www.aelf.org/romain/messe' }),
        ),
      })),
    }))

    // Need to re-import to pick up the new mock
    const { TodayLiturgicalStrip: TodayLiturgicalStripFallback } =
      await import('../../../components/home/today-strip')
    render(await TodayLiturgicalStripFallback({ intention: mockIntention }))

    expect(screen.getByText(/Voir les lectures du jour/i)).toBeInTheDocument()
  })
})
