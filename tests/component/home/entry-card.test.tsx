import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useRouter } from 'next/navigation'
import { HomeEntryCard } from '../../../components/home/entry-card'

vi.mock('next/navigation', () => ({
  useRouter: vi.fn(() => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
  })),
}))

vi.mock('../../../lib/analytics/plausible', () => ({
  trackEvent: vi.fn(),
}))

describe('HomeEntryCard', () => {
  it('renders 3 accent variants with correct aria-labels', () => {
    const { rerender } = render(
      <HomeEntryCard
        title="Prier"
        description="Lectures du jour"
        cta="Aller →"
        href="/prier"
        accentColor="#7b5ea7"
        icon="prayer"
        ariaLabel="Aller à la rubrique Prier"
      />,
    )

    expect(screen.getByRole('link', { name: /Aller à la rubrique Prier/i })).toBeInTheDocument()
    expect(screen.getByText('Prier')).toBeInTheDocument()

    rerender(
      <HomeEntryCard
        title="Communauté"
        description="Calendrier"
        cta="Aller →"
        href="/communaute"
        accentColor="var(--color-primary)"
        icon="community"
        ariaLabel="Aller à la rubrique Communauté"
      />,
    )
    expect(
      screen.getByRole('link', { name: /Aller à la rubrique Communauté/i }),
    ).toBeInTheDocument()

    rerender(
      <HomeEntryCard
        title="Démarches"
        description="Baptême"
        cta="Aller →"
        href="/demarches"
        accentColor="var(--color-tertiary)"
        icon="procedures"
        ariaLabel="Aller à la rubrique Démarches"
      />,
    )
    expect(screen.getByRole('link', { name: /Aller à la rubrique Démarches/i })).toBeInTheDocument()
  })

  it('does not prefetch on mount', () => {
    const prefetch = vi.fn()
    vi.mocked(useRouter).mockReturnValue({
      push: vi.fn(),
      replace: vi.fn(),
      prefetch,
      back: vi.fn(),
      forward: vi.fn(),
      refresh: vi.fn(),
    } as unknown as ReturnType<typeof useRouter>)

    render(
      <HomeEntryCard
        title="Prier"
        description="Lectures du jour"
        cta="Aller →"
        href="/prier"
        accentColor="#7b5ea7"
        icon="prayer"
        ariaLabel="Aller à la rubrique Prier"
      />,
    )

    expect(prefetch).not.toHaveBeenCalled()
  })
})
