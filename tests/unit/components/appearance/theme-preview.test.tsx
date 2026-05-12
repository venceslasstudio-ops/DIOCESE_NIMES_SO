import { describe, it, expect } from 'vitest'
import { render } from '@testing-library/react'
import { ThemePreview } from '@/components/appearance/theme-preview'

describe('ThemePreview', () => {
  it('renders light variant', () => {
    const { container } = render(<ThemePreview variant="light" />)
    expect(container.firstChild).toBeTruthy()
    // Preview is aria-hidden
    expect(container.querySelector('[aria-hidden="true"]')).toBeTruthy()
  })

  it('renders dark variant', () => {
    const { container } = render(<ThemePreview variant="dark" />)
    expect(container.firstChild).toBeTruthy()
  })

  it('renders auto variant', () => {
    const { container } = render(<ThemePreview variant="auto" />)
    expect(container.firstChild).toBeTruthy()
  })

  it('is aria-hidden for all variants', () => {
    const variants = ['light', 'dark', 'auto'] as const
    for (const variant of variants) {
      const { container } = render(<ThemePreview variant={variant} />)
      expect(container.querySelector('[aria-hidden="true"]')).toBeTruthy()
    }
  })
})
