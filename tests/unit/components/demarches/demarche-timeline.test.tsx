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
    expect(screen.getByRole('heading', { name: 'Le parcours pas à pas' })).toBeInTheDocument()
    for (const step of parcours) {
      expect(screen.getByRole('heading', { name: step.etape })).toBeInTheDocument()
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
    const spans = container.querySelectorAll('ol > li > span[aria-hidden="true"]')
    expect(spans).toHaveLength(3)
    expect(spans[0]).toHaveTextContent('1')
    expect(spans[1]).toHaveTextContent('2')
    expect(spans[2]).toHaveTextContent('3')
  })
})
