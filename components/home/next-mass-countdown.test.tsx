import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, cleanup, waitFor, act } from '@testing-library/react'
import { NextMassCountdown } from './next-mass-countdown'
import type { NextMassInfo } from '../../lib/horaires/types'

describe('NextMassCountdown', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    })
  })

  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  const baseMass: NextMassInfo = {
    paroisseSlug: 'bethleem',
    paroisseNom: 'Bethléem',
    paroisseCouleur: '#7a9e7e',
    paroisseLat: 43.8367,
    paroisseLng: 4.3601,
    paroisseAdresse: '123 rue Test',
    dateTime: '2026-05-13T18:30:00+02:00',
    source: 'regulier',
    label: 'Messe de semaine',
    eventSlug: null,
    couleurLiturgique: 'vert',
    fete: null,
    imminent: false,
    finished: false,
  }

  it('affiche le label et le countdown initial', () => {
    // now = 17:00 UTC, mass = 19:30 UTC (= 21:30 Paris +02:00, dans 2h30)
    vi.setSystemTime(new Date('2026-05-13T17:00:00Z'))

    const mass: NextMassInfo = {
      ...baseMass,
      dateTime: '2026-05-13T21:30:00+02:00',
    }

    render(<NextMassCountdown initial={mass} />)
    expect(screen.getByText(/Prochaine messe/i)).toBeInTheDocument()
    expect(screen.getByText(/Aujourd'hui/i)).toBeInTheDocument()
  })

  it('affiche "Messe en cours" quand la messe a commencé', () => {
    // now = 20:00 UTC, mass = 19:30 UTC (= 21:30 Paris, dans le passé)
    vi.setSystemTime(new Date('2026-05-13T20:00:00Z'))

    const massInProgress: NextMassInfo = {
      ...baseMass,
      dateTime: '2026-05-13T21:30:00+02:00',
      imminent: true,
    }

    render(<NextMassCountdown initial={massInProgress} />)
    expect(screen.getAllByText(/Messe en cours/i).length).toBeGreaterThanOrEqual(1)
  })

  it('affiche le fallback si initial est null', () => {
    render(<NextMassCountdown initial={null} />)
    expect(screen.getByText(/Horaires indisponibles/i)).toBeInTheDocument()
  })

  it('affiche le badge Bientôt si imminent', () => {
    // now = 18:00 UTC, mass = 19:30 UTC (= 21:30 Paris, dans 1h30 → imminent)
    vi.setSystemTime(new Date('2026-05-13T18:00:00Z'))

    const imminentMass: NextMassInfo = {
      ...baseMass,
      dateTime: '2026-05-13T21:30:00+02:00',
      imminent: true,
    }

    render(<NextMassCountdown initial={imminentMass} />)
    const badges = screen.getAllByTestId('badge-bientot')
    expect(badges.length).toBeGreaterThanOrEqual(1)
    expect(badges[0]).toHaveTextContent('Bientôt')
  })

  it('tick 1min met à jour le countdown quand > 1h', async () => {
    // now = 17:00 UTC, mass = 19:30 UTC (= 21:30 Paris, dans 2h30)
    vi.setSystemTime(new Date('2026-05-13T17:00:00Z'))

    const mass: NextMassInfo = {
      ...baseMass,
      dateTime: '2026-05-13T21:30:00+02:00',
    }

    render(<NextMassCountdown initial={mass} />)
    expect(screen.getByTestId('countdown-text')).toHaveTextContent(/dans 2 h/i)

    // Avance de 1 minute
    await act(() => vi.advanceTimersByTime(60_000))
    expect(screen.getByTestId('countdown-text')).toHaveTextContent(/dans 2 h 29 min/i)
  })

  it('tick seconde quand ≤ 5 min restant', async () => {
    // now = 19:26 UTC, mass = 19:30 UTC (= 21:30 Paris, dans 4 min)
    vi.setSystemTime(new Date('2026-05-13T19:26:00Z'))

    const mass: NextMassInfo = {
      ...baseMass,
      dateTime: '2026-05-13T21:30:00+02:00',
    }

    render(<NextMassCountdown initial={mass} />)
    expect(screen.getByTestId('countdown-text')).toHaveTextContent(/dans 4 min/i)

    // Avance de 1 seconde
    await act(() => vi.advanceTimersByTime(1_000))
    expect(screen.getByTestId('countdown-text')).toHaveTextContent(/dans 3 min 59 s/i)
  })

  it('fetch la prochaine messe au T0+75min', async () => {
    const fetchSpy = vi.fn().mockResolvedValue({
      json: () =>
        Promise.resolve({
          ...baseMass,
          dateTime: '2026-05-14T18:30:00+02:00',
          label: 'Messe de demain',
        }),
    })
    vi.stubGlobal('fetch', fetchSpy)

    // now = 20:46 UTC, mass = 19:30 UTC (= 21:30 Paris, terminée à 20:45 UTC = T0+75min)
    vi.setSystemTime(new Date('2026-05-13T20:46:00Z'))

    const mass: NextMassInfo = {
      ...baseMass,
      dateTime: '2026-05-13T21:30:00+02:00',
    }

    render(<NextMassCountdown initial={mass} />)
    expect(screen.getByTestId('countdown-text')).toHaveTextContent(/Messe en cours/i)

    // Flush microtasks (fetch .then callbacks)
    await act(() => Promise.resolve())

    expect(fetchSpy).toHaveBeenCalledWith('/api/horaires/next-mass?paroisse=bethleem')
    // Vérifie que le datetime a changé
    expect(screen.getByRole('time')).toHaveAttribute('dateTime', '2026-05-14T18:30:00+02:00')
  })

  it('désactive les transitions sous prefers-reduced-motion', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    vi.setSystemTime(new Date('2026-05-13T17:00:00Z'))

    const mass: NextMassInfo = {
      ...baseMass,
      dateTime: '2026-05-13T21:30:00+02:00',
    }

    const { container } = render(<NextMassCountdown initial={mass} />)
    const countdownSpan = container.querySelector('span.text-sm')
    expect(countdownSpan).not.toBeNull()
    expect(countdownSpan!.className).not.toContain('transition-opacity')
  })

  it("aria-live n'annonce qu'aux paliers", () => {
    vi.setSystemTime(new Date('2026-05-13T17:00:00Z'))

    const mass: NextMassInfo = {
      ...baseMass,
      dateTime: '2026-05-13T21:30:00+02:00',
    }

    const { container } = render(<NextMassCountdown initial={mass} />)
    const liveRegion = container.querySelector('span[aria-live="polite"]')
    expect(liveRegion).not.toBeNull()
    // Au démarrage (>1h), le niveau est 'none' → ariaText vide
    expect(liveRegion!.textContent).toBe('')
  })
})
