import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Input } from '@/components/ui/input'

describe('Input a11y', () => {
  it('renders as a textbox', () => {
    render(<Input aria-label="Search" />)
    expect(screen.getByRole('textbox')).toBeInTheDocument()
  })

  it('has focus-visible ring styles', () => {
    render(<Input aria-label="Test" />)
    const input = screen.getByRole('textbox')
    expect(input).toHaveClass('focus-visible:ring-2')
    expect(input).toHaveClass('focus-visible:ring-ring')
  })
})
