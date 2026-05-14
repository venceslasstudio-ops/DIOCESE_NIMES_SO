import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ParishSelector } from '@/components/parish-selector/parish-selector'
import { ParishProvider } from '@/lib/parish-context'

function renderWithProvider(ui: React.ReactNode) {
  return render(
    <ParishProvider
      paroisses={[{ id: 1, slug: 'a', nom: 'Paroisse A', couleur: null } as any]}
      defaultParish={null}
    >
      {ui}
    </ParishProvider>,
  )
}

describe('ParishSelector a11y', () => {
  it('has tabs with aria-selected for selection state', () => {
    // mode='hero' is required because usePathname mock returns '/' which hides default mode
    renderWithProvider(<ParishSelector mode="hero" />)
    const tabs = screen.getAllByRole('tab')
    expect(tabs.length).toBeGreaterThan(0)
    for (const tab of tabs) {
      expect(tab).toHaveAttribute('aria-selected')
    }
  })

  it('supports arrow key navigation (right arrow moves focus)', async () => {
    renderWithProvider(<ParishSelector mode="hero" />)
    const tabs = screen.getAllByRole('tab')
    if (tabs.length < 2) return
    const first = tabs[0]
    const second = tabs[1]
    if (!first || !second) return
    first.focus()
    await userEvent.keyboard('{ArrowRight}')
    expect(document.activeElement).toBe(second)
  })
})
