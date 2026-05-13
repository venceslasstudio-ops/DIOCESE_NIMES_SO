import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, waitFor, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { VoiceSearchButton } from '@/components/search/voice-search-button'

interface MockRecognitionInstance {
  start: ReturnType<typeof vi.fn>
  stop: ReturnType<typeof vi.fn>
  abort: ReturnType<typeof vi.fn>
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((e: unknown) => void) | null
  onerror: ((e: unknown) => void) | null
  onend: (() => void) | null
}

let lastInstance: MockRecognitionInstance | null = null

function mockSpeechSupported() {
  lastInstance = null
  ;(window as unknown as Record<string, unknown>).SpeechRecognition = class {
    start = vi.fn()
    stop = vi.fn(function (this: MockRecognitionInstance) {
      if (this.onend) this.onend()
    })
    abort = vi.fn()
    lang = ''
    continuous = false
    interimResults = false
    onresult: ((e: unknown) => void) | null = null
    onerror: ((e: unknown) => void) | null = null
    onend: (() => void) | null = null
    constructor() {
      lastInstance = this as unknown as MockRecognitionInstance
    }
  }
}

function mockSpeechUnsupported() {
  lastInstance = null
  delete (window as unknown as Record<string, unknown>).SpeechRecognition
  delete (window as unknown as Record<string, unknown>).webkitSpeechRecognition
}

function mockPermissionDenied() {
  Object.defineProperty(navigator, 'permissions', {
    value: {
      query: vi.fn().mockResolvedValue({ state: 'denied' }),
    },
    configurable: true,
  })
}

function mockPermissionGranted() {
  Object.defineProperty(navigator, 'permissions', {
    value: {
      query: vi.fn().mockResolvedValue({ state: 'granted' }),
    },
    configurable: true,
  })
}

describe('VoiceSearchButton', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockPermissionGranted()
  })

  afterEach(() => {
    cleanup()
  })

  it('renders nothing when SpeechRecognition is not supported', () => {
    mockSpeechUnsupported()
    const onResult = vi.fn()
    const { container } = render(<VoiceSearchButton onResult={onResult} />)
    expect(container.firstChild).toBeNull()
  })

  it('renders mic button when supported', () => {
    mockSpeechSupported()
    const onResult = vi.fn()
    render(<VoiceSearchButton onResult={onResult} />)
    expect(screen.getByRole('button', { name: /^Recherche vocale$/i })).toBeInTheDocument()
  })

  it('has correct aria attributes in idle state', () => {
    mockSpeechSupported()
    const onResult = vi.fn()
    render(<VoiceSearchButton onResult={onResult} />)
    const btn = screen.getByRole('button', { name: /^Recherche vocale$/i })
    expect(btn).toHaveAttribute('aria-pressed', 'false')
  })

  it('does not render when enabled=false', () => {
    mockSpeechSupported()
    const onResult = vi.fn()
    const { container } = render(<VoiceSearchButton onResult={onResult} enabled={false} />)
    expect(container.firstChild).toBeNull()
  })

  it('does not render when microphone permission is denied', async () => {
    mockSpeechSupported()
    mockPermissionDenied()
    const onResult = vi.fn()
    const { container } = render(<VoiceSearchButton onResult={onResult} />)
    await waitFor(() => {
      expect(container.firstChild).toBeNull()
    })
  })

  it('shows tooltip with error message in error state', async () => {
    mockSpeechSupported()
    const user = userEvent.setup()
    const onResult = vi.fn()
    const onError = vi.fn()
    render(<VoiceSearchButton onResult={onResult} onError={onError} />)
    const btn = screen.getByRole('button', { name: /^Recherche vocale$/i })
    await user.click(btn)
    expect(lastInstance).not.toBeNull()
    if (lastInstance?.onerror) {
      lastInstance.onerror({ error: 'network', message: 'Network error' })
    }
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /^Recherche vocale$/i })).toHaveAttribute(
        'title',
        'Network error',
      )
    })
  })

  it('calls onEnd when listening stops', async () => {
    mockSpeechSupported()
    const user = userEvent.setup()
    const onResult = vi.fn()
    const onEnd = vi.fn()
    render(<VoiceSearchButton onResult={onResult} onEnd={onEnd} />)
    const btn = screen.getByRole('button', { name: /^Recherche vocale$/i })
    await user.click(btn)
    await user.click(btn)
    await waitFor(() => {
      expect(onEnd).toHaveBeenCalled()
    })
  })
})
