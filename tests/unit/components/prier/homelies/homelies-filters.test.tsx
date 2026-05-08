import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { HomeliesFilters } from '../../../../../components/prier/homelies/homelies-filters'
import { useRouter, useSearchParams, usePathname } from 'next/navigation'

vi.mock('next/navigation', () => ({
  useRouter: vi.fn(),
  useSearchParams: vi.fn(),
  usePathname: vi.fn(),
}))

describe('HomeliesFilters', () => {
  const mockReplace = vi.fn()
  const mockPathname = '/prier/homelies'

  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(useRouter).mockReturnValue({ replace: mockReplace } as any)
    vi.mocked(usePathname).mockReturnValue(mockPathname)
    vi.mocked(useSearchParams).mockReturnValue(new URLSearchParams() as any)
  })

  afterEach(() => {
    cleanup()
  })

  

  it('renders input with empty initial value', () => {
    render(<HomeliesFilters />)
    const input = screen.getByRole('textbox', { name: /rechercher un prêtre/i })
    expect(input).toHaveValue('')
  })

  it('renders input with initial value from url', () => {
    vi.mocked(useSearchParams).mockReturnValue(new URLSearchParams('?pretre=Jean') as any)
    render(<HomeliesFilters />)
    const input = screen.getByRole('textbox', { name: /rechercher un prêtre/i })
    expect(input).toHaveValue('Jean')
  })

  it('updates URL after typing (debounce)', async () => {
    render(<HomeliesFilters />)
    const input = screen.getByRole('textbox', { name: /rechercher un prêtre/i })
    
    fireEvent.change(input, { target: { value: 'Paul' } })
    
    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith('/prier/homelies?pretre=Paul', { scroll: false })
    }, { timeout: 600 })
  })

  it('clears URL param when clear button clicked', async () => {
    vi.mocked(useSearchParams).mockReturnValue(new URLSearchParams('?pretre=Jean') as any)
    render(<HomeliesFilters />)
    
    const clearButton = screen.getByRole('button', { name: /effacer le filtre/i })
    fireEvent.click(clearButton)
    
    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith('/prier/homelies', { scroll: false })
    })
  })
})
