import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, cleanup, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SearchBar } from '@/components/search/search-bar'

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
  }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}))

const storage: Record<string, string | undefined> = {}
Object.defineProperty(window, 'localStorage', {
  value: {
    getItem: (k: string) => storage[k] ?? null,
    setItem: (k: string, v: string) => {
      storage[k] = v
    },
    removeItem: (k: string) => {
      storage[k] = undefined
    },
    clear: () => {
      Object.keys(storage).forEach((k) => {
        storage[k] = undefined
      })
    },
  },
})

function mockSpeech() {
  ;(window as unknown as Record<string, unknown>).SpeechRecognition = class {
    start = vi.fn()
    stop = vi.fn()
    abort = vi.fn()
    lang = ''
    continuous = false
    interimResults = false
    onresult: ((e: unknown) => void) | null = null
    onerror: ((e: unknown) => void) | null = null
    onend: (() => void) | null = null
  }
}

describe('SearchBar voice', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    Object.keys(storage).forEach((k) => {
      storage[k] = undefined
    })
    mockSpeech()
    localStorage.setItem('voiceSearchEnabled', 'true')
  })

  afterEach(() => {
    cleanup()
  })

  it('renders mic button', async () => {
    render(<SearchBar />)
    const btn = await screen.findByRole('button', { name: /recherche vocale/i })
    expect(btn).toBeInTheDocument()
  })

  it('hides mic when disabled', () => {
    localStorage.setItem('voiceSearchEnabled', 'false')
    render(<SearchBar />)
    expect(screen.queryByRole('button', { name: /recherche vocale/i })).toBeNull()
  })

  it('shows listening banner on mic click', async () => {
    const user = userEvent.setup()
    render(<SearchBar />)
    const micBtn = await screen.findByRole('button', { name: /recherche vocale/i })
    await user.click(micBtn)
    await waitFor(() => {
      expect(screen.getByTestId('voice-listening-banner')).toBeInTheDocument()
    })
  })

  it('has one combobox input', () => {
    render(<SearchBar />)
    expect(screen.queryAllByRole('combobox')).toHaveLength(1)
  })

  it('has one mobile search button', () => {
    render(<SearchBar />)
    expect(screen.queryAllByRole('button', { name: /ouvrir la recherche/i })).toHaveLength(1)
  })
})
