import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { IntentionDuJour } from '../../../../components/prier/intention-du-jour'

vi.mock('../../../../lib/prier/getIntentionDuJour', () => ({
  getIntentionDuJour: vi.fn().mockResolvedValue({
    texte: 'Paix dans le monde',
    anonyme: false,
    prenom: 'Jean',
    fallback: false,
  }),
}))

describe('IntentionDuJour Component', () => {
  it('renders the intention text and author', async () => {
    // Next.js RSC in tests requires awaiting the component function
    const ResolvedComponent = await IntentionDuJour()
    render(ResolvedComponent)

    expect(screen.getByText('Intention du Jour')).toBeDefined()
    expect(screen.getByText(/"Paix dans le monde"/)).toBeDefined()
    expect(screen.getByText(/— Jean/)).toBeDefined()

    const link = screen.getByRole('link', { name: /Déposer une intention/i })
    expect(link).toBeDefined()
    expect(link.getAttribute('href')).toBe('/prier/intentions')
  })
})
