import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { NavbarShell } from '@/components/navbar/navbar-shell'

describe('Navbar a11y', () => {
  it('has navigation landmark with aria-label', () => {
    render(<NavbarShell />)
    expect(screen.getByRole('navigation', { name: /navigation principale/i })).toBeInTheDocument()
  })

  it('has id main-nav for skip links', () => {
    render(<NavbarShell />)
    const nav = screen.getByRole('navigation')
    expect(nav).toHaveAttribute('id', 'main-nav')
  })
})
