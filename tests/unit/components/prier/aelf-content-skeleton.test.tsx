import { describe, expect, it } from 'vitest'
import { render } from '@testing-library/react'
import { AelfContentSkeleton } from '../../../../components/prier/aelf-content-skeleton'

describe('AelfContentSkeleton', () => {
  it('renders without errors', () => {
    const { container } = render(<AelfContentSkeleton />)
    expect(container.firstChild).not.toBeNull()
  })

  it('has aria-busy attribute for accessibility', () => {
    const { container } = render(<AelfContentSkeleton />)
    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull()
  })

  it('applies animate-pulse for visual feedback', () => {
    const { container } = render(<AelfContentSkeleton />)
    const root = container.firstChild as HTMLElement
    expect(root.className).toContain('animate-pulse')
  })
})
