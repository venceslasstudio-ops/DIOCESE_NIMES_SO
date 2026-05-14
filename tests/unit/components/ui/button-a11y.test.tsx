import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Button } from '@/components/ui/button'

describe('Button a11y', () => {
  it('renders as a native button element', () => {
    render(<Button>Click me</Button>)
    expect(screen.getByRole('button', { name: /click me/i })).toBeInTheDocument()
  })

  it('is focusable', () => {
    render(<Button>Focusable</Button>)
    const btn = screen.getByRole('button')
    btn.focus()
    expect(btn).toHaveFocus()
  })

  it('has accessible name when using asChild with a link', () => {
    render(
      <Button asChild>
        <a href="https://example.com">Home</a>
      </Button>,
    )
    expect(screen.getByRole('link', { name: /home/i })).toBeInTheDocument()
  })
})
