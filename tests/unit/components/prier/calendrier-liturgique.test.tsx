import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { CalendrierLiturgique } from '@/components/prier/calendrier-liturgique'

describe('CalendrierLiturgique', () => {
  it('renders the correct current season based on provided date', () => {
    // Christmas 2025
    render(<CalendrierLiturgique date={new Date(2025, 11, 25)} />)

    // Le nom de la saison doit être affiché
    expect(screen.getByText('Temps de Noël')).toBeDefined()
    expect(screen.getByText('Année liturgique 2026')).toBeDefined()

    // Le role="region" avec aria-label doit être présent pour l'A11y
    const region = screen.getByRole('region')
    expect(region.getAttribute('aria-label')).toBe('Calendrier liturgique: Temps de Noël')
  })

  it('renders all liturgical segments for the year', () => {
    const { container } = render(<CalendrierLiturgique date={new Date(2026, 3, 5)} />) // Easter 2026

    // Il devrait y avoir 6 segments temporels
    const segments = container.querySelectorAll('[title]')
    expect(segments.length).toBe(6)

    expect(segments[0]?.getAttribute('title')).toBe("Temps de l'Avent")
    expect(segments[1]?.getAttribute('title')).toBe('Temps de Noël')
    expect(segments[2]?.getAttribute('title')).toBe('Temps Ordinaire')
    expect(segments[3]?.getAttribute('title')).toBe('Temps du Carême')
    expect(segments[4]?.getAttribute('title')).toBe('Temps de Pâques')
    expect(segments[5]?.getAttribute('title')).toBe('Temps Ordinaire')
  })

  it('supports custom className injection', () => {
    const { container } = render(<CalendrierLiturgique className="test-class mb-8" />)
    expect(container.firstChild).toHaveClass('mb-8', 'test-class')
  })
})
