import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { StickyCallButton } from '@/components/veille-obseques/sticky-call-button'

vi.mock('@/lib/analytics/plausible', () => ({
  trackEvent: vi.fn(),
}))

import { trackEvent } from '@/lib/analytics/plausible'

describe('StickyCallButton', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it('renders a tel link with correct href', () => {
    render(<StickyCallButton phoneE164="+33608938107" phoneDisplay="06 08 93 81 07" />)
    const link = screen.getByRole('link')
    expect(link).toBeVisible()
    expect(link).toHaveAttribute('href', 'tel:+33608938107')
  })

  it('has explicit aria-label with spelled phone number', () => {
    render(<StickyCallButton phoneE164="+33608938107" phoneDisplay="06 08 93 81 07" />)
    const link = screen.getByRole('link')
    expect(link).toHaveAttribute(
      'aria-label',
      "Appeler la ligne d'urgence obsèques au zéro six, zéro huit, quatre-vingt-treize, quatre-vingt-un, zéro sept, disponible vingt-quatre heures sur vingt-quatre",
    )
  })

  it('has data-plausible-event-name attribute', () => {
    render(<StickyCallButton phoneE164="+33608938107" phoneDisplay="06 08 93 81 07" />)
    const link = screen.getByRole('link')
    expect(link).toHaveAttribute('data-plausible-event-name', 'obseques-tel-click')
  })

  it('has role region wrapper', () => {
    render(<StickyCallButton phoneE164="+33608938107" phoneDisplay="06 08 93 81 07" />)
    const region = screen.getByRole('region', { name: /Appel rapide veille obsèques/i })
    expect(region).toBeVisible()
  })

  it('tracks click event with correct name', () => {
    render(<StickyCallButton phoneE164="+33608938107" phoneDisplay="06 08 93 81 07" />)
    const link = screen.getByRole('link')
    fireEvent.click(link)
    expect(trackEvent).toHaveBeenCalledWith('obseques-tel-click')
  })
})
