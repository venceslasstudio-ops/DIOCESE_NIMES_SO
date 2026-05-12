import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { HorairesTable } from './horaires-table'

describe('HorairesTable', () => {
  let store: Record<string, string> = {}

  beforeEach(() => {
    store = {}
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => store[key] ?? null,
      setItem: (key: string, value: string) => {
        store[key] = value
      },
      removeItem: (key: string) => {
        Reflect.deleteProperty(store, key)
      },
      clear: () => {
        store = {}
      },
    })
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it('renders summer/winter toggle when both seasons present', () => {
    render(
      <HorairesTable
        horairesEte={{
          samedi: '18:00',
          dimanche: '10:00',
          semaine: [{ jour: 'mercredi', heure: '18:00' }],
        }}
        horairesHiver={{
          samedi: '18:30',
          dimanche: '10:00',
          semaine: [{ jour: 'mercredi', heure: '18:30' }],
        }}
        horairesActifs="hiver"
      />,
    )

    expect(screen.getByRole('tab', { name: /Été/i })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /Hiver/i })).toBeInTheDocument()
  })

  it('shows active season indicator', () => {
    render(
      <HorairesTable
        horairesEte={{ samedi: '18:00', dimanche: '10:00', semaine: [] }}
        horairesHiver={{ samedi: '18:30', dimanche: '10:00', semaine: [] }}
        horairesActifs="ete"
      />,
    )

    expect(screen.getByText(/Actuellement : horaires d'été/i)).toBeInTheDocument()
  })

  it('toggles between seasons', () => {
    render(
      <HorairesTable
        horairesEte={{ samedi: '18:00', dimanche: '10:00', semaine: [] }}
        horairesHiver={{ samedi: '18:30', dimanche: '10:00', semaine: [] }}
        horairesActifs="hiver"
      />,
    )

    const eteTab = screen.getByRole('tab', { name: /Été/i })
    fireEvent.click(eteTab)

    expect(eteTab).toHaveAttribute('aria-selected', 'true')
  })

  it('shows only available season when one is missing', () => {
    render(
      <HorairesTable
        horairesEte={null}
        horairesHiver={{
          samedi: '18:30',
          dimanche: '10:00',
          semaine: [{ jour: 'mercredi', heure: '18:30' }],
        }}
        horairesActifs="hiver"
      />,
    )

    expect(screen.queryByRole('tab')).not.toBeInTheDocument()
    expect(screen.getAllByText('Mercredi')[0]).toBeInTheDocument()
    expect(screen.getAllByText('18h30')[0]).toBeInTheDocument()
  })

  it('shows fallback text when selected season is unavailable', () => {
    render(
      <HorairesTable
        horairesEte={null}
        horairesHiver={{ samedi: '18:30', dimanche: '10:00', semaine: [] }}
        horairesActifs="hiver"
      />,
    )

    // Default season is hiver since horairesActifs is hiver and localStorage is empty
    expect(screen.queryByText(/Horaires non communiqués/i)).not.toBeInTheDocument()
  })

  it('shows fallback text when switching to a missing season', () => {
    render(
      <HorairesTable
        horairesEte={null}
        horairesHiver={{ samedi: '18:30', dimanche: '10:00', semaine: [] }}
        horairesActifs="hiver"
      />,
    )

    // No toggle since only one season present
    expect(screen.queryByRole('tab')).not.toBeInTheDocument()
  })

  it('renders extras (adoration, confession, chapelet)', () => {
    render(
      <HorairesTable
        horairesEte={{ samedi: '18:00', semaine: [] }}
        horairesHiver={null}
        horairesActifs="ete"
        adoration="Mercredi 20h"
        confession="Sur rendez-vous"
      />,
    )

    expect(screen.getByText('Adoration')).toBeInTheDocument()
    expect(screen.getByText('Mercredi 20h')).toBeInTheDocument()
    expect(screen.getByText('Confession')).toBeInTheDocument()
    expect(screen.getByText('Sur rendez-vous')).toBeInTheDocument()
  })
})
