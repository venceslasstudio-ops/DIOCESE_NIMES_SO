import { afterEach, describe, it, expect } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'

afterEach(cleanup)

import { DemarcheTimeline } from '@/components/demarches/demarche-timeline'

describe('<DemarcheTimeline>', () => {
  const parcours = [
    { etape: 'Premier contact', description: 'Tu nous écris ou tu appelles.' },
    { etape: 'Préparation', description: 'Quelques rencontres pour découvrir.' },
    { etape: 'Célébration', description: 'Le baptême est célébré.' },
  ]

  it('rend toutes les étapes', () => {
    render(<DemarcheTimeline parcours={parcours} />)
    for (const step of parcours) {
      expect(screen.getByText(step.etape)).toBeInTheDocument()
      expect(screen.getByText(step.description)).toBeInTheDocument()
    }
  })

  it('utilise un ol sémantique', () => {
    const { container } = render(<DemarcheTimeline parcours={parcours} />)
    const ol = container.querySelector('ol')
    expect(ol).toBeInTheDocument()
    const lis = ol?.querySelectorAll('li')
    expect(lis).toHaveLength(3)
  })

  it('affiche les numéros 1, 2, 3', () => {
    const { container } = render(<DemarcheTimeline parcours={parcours} />)
    // Canvas redesign: number bubble is rendered with a div (was a span before).
    const bubbles = container.querySelectorAll('ol > li [aria-hidden="true"]')
    expect(bubbles.length).toBeGreaterThanOrEqual(3)
    const numberTexts = Array.from(bubbles).map((n) => n.textContent?.trim())
    expect(numberTexts).toContain('1')
    expect(numberTexts).toContain('2')
    expect(numberTexts).toContain('3')
  })
})
