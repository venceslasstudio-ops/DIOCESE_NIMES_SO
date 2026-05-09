import { render, screen, cleanup } from '@testing-library/react'
import { describe, it, expect, afterEach } from 'vitest'
import { EvenementCard } from '@/components/communaute/calendrier/evenement-card'
import { format } from 'date-fns'

describe('EvenementCard', () => {
  afterEach(() => {
    cleanup()
  })

  it('rendu avec le titre, date et catégorie', () => {
    const date = new Date('2026-05-10T10:30:00Z')
    render(
      <EvenementCard
        id="evt-1"
        titre="Messe des familles"
        dateDebut={date}
        categorie="messe"
      />
    )

    expect(screen.getByText('Messe des familles')).toBeDefined()
    expect(screen.getByText(format(date, 'HH:mm'))).toBeDefined()
    expect(screen.getByText('messe')).toBeDefined()
  })

  it('rendu avec le lieu (si présent)', () => {
    const date = new Date('2026-05-10T10:30:00Z')
    render(
      <EvenementCard
        id="evt-2"
        titre="Réunion EAP"
        dateDebut={date}
        categorie="reunion"
        lieu="Salles paroissiales, Bethléem"
      />
    )

    expect(screen.getByText('Salles paroissiales, Bethléem')).toBeDefined()
  })

  it('rendu avec categorieSpeciale', () => {
    const date = new Date('2026-05-10T10:30:00Z')
    render(
      <EvenementCard
        id="evt-3"
        titre="Messe Chrismale"
        dateDebut={date}
        categorie="messe"
        categorieSpeciale="messe-chrismale"
      />
    )

    expect(screen.getByText('messe chrismale')).toBeDefined()
  })

  it('génère un lien correct', () => {
    const date = new Date('2026-05-10T10:30:00Z')
    render(
      <EvenementCard
        id="evt-4"
        slug="messe-speciale"
        titre="Messe spéciale"
        dateDebut={date}
        categorie="messe"
      />
    )

    const link = screen.getByRole('link')
    expect(link.getAttribute('href')).toBe('/communaute/calendrier/messe-speciale')
  })
})
