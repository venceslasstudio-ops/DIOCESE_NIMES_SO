import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useVoiceSearch, type VoiceSearchError } from '@/components/search/use-voice-search'

function createMockRecognition() {
  const handlers = {
    onresult: null as ((e: unknown) => void) | null,
    onerror: null as ((e: unknown) => void) | null,
    onend: null as (() => void) | null,
  }
  const instance = {
    lang: '',
    continuous: false,
    interimResults: false,
    start: vi.fn(),
    stop: vi.fn(),
    abort: vi.fn(),
    get onresult() {
      return handlers.onresult
    },
    set onresult(fn: ((e: unknown) => void) | null) {
      handlers.onresult = fn
    },
    get onerror() {
      return handlers.onerror
    },
    set onerror(fn: ((e: unknown) => void) | null) {
      handlers.onerror = fn
    },
    get onend() {
      return handlers.onend
    },
    set onend(fn: (() => void) | null) {
      handlers.onend = fn
    },
  }
  return { instance, handlers }
}

describe('useVoiceSearch', () => {
  let mockRecognition: ReturnType<typeof createMockRecognition>
  let SpeechRecognitionCtor: ReturnType<typeof vi.fn>

  beforeEach(() => {
    vi.useFakeTimers()
    mockRecognition = createMockRecognition()
    SpeechRecognitionCtor = vi.fn(() => mockRecognition.instance)
    ;(window as unknown as Record<string, unknown>).SpeechRecognition = SpeechRecognitionCtor
  })

  afterEach(() => {
    vi.useRealTimers()
    delete (window as unknown as Record<string, unknown>).SpeechRecognition
  })

  it('starts in idle state', () => {
    const onResult = vi.fn()
    const { result } = renderHook(() => useVoiceSearch({ onResult }))
    expect(result.current.state).toBe('idle')
    expect(result.current.error).toBeNull()
  })

  it('transitions to listening on start', async () => {
    const onResult = vi.fn()
    const { result } = renderHook(() => useVoiceSearch({ onResult }))
    await act(async () => {
      await result.current.start()
    })
    expect(result.current.state).toBe('listening')
    expect(mockRecognition.instance.start).toHaveBeenCalled()
  })

  it('sets lang to fr-FR by default', async () => {
    const onResult = vi.fn()
    const { result } = renderHook(() => useVoiceSearch({ onResult }))
    await act(async () => {
      await result.current.start()
    })
    expect(mockRecognition.instance.lang).toBe('fr-FR')
  })

  it('calls onResult with interim transcript', async () => {
    const onResult = vi.fn()
    const { result } = renderHook(() => useVoiceSearch({ onResult }))
    await act(async () => {
      await result.current.start()
    })

    act(() => {
      mockRecognition.handlers.onresult?.({
        resultIndex: 0,
        results: [{ isFinal: false, length: 1, 0: { transcript: 'bonjour', confidence: 0.9 } }],
      })
    })

    expect(onResult).toHaveBeenCalledWith('bonjour', false)
  })

  it('calls onResult with final transcript and transitions to processing', async () => {
    const onResult = vi.fn()
    const { result } = renderHook(() => useVoiceSearch({ onResult }))
    await act(async () => {
      await result.current.start()
    })

    act(() => {
      mockRecognition.handlers.onresult?.({
        resultIndex: 0,
        results: [
          { isFinal: true, length: 1, 0: { transcript: 'messe dimanche', confidence: 0.95 } },
        ],
      })
    })

    expect(onResult).toHaveBeenCalledWith('messe dimanche', true)
    expect(result.current.state).toBe('processing')
  })

  it('stops after final result with 200ms delay', async () => {
    const onResult = vi.fn()
    const { result } = renderHook(() => useVoiceSearch({ onResult }))
    await act(async () => {
      await result.current.start()
    })

    act(() => {
      mockRecognition.handlers.onresult?.({
        resultIndex: 0,
        results: [{ isFinal: true, length: 1, 0: { transcript: 'test', confidence: 1 } }],
      })
    })

    act(() => {
      vi.advanceTimersByTime(200)
    })
    expect(result.current.state).toBe('idle')
  })

  it('handles no-speech timeout after 8s', async () => {
    const onResult = vi.fn()
    const onError = vi.fn()
    const { result } = renderHook(() => useVoiceSearch({ onResult, onError }))
    await act(async () => {
      await result.current.start()
    })

    act(() => {
      vi.advanceTimersByTime(8000)
    })

    expect(result.current.state).toBe('error')
    expect(result.current.error?.code).toBe('no-speech')
    expect(onError).toHaveBeenCalledWith(expect.objectContaining({ code: 'no-speech' }))
  })

  it('stops after max duration of 30s', async () => {
    const onResult = vi.fn()
    const { result } = renderHook(() => useVoiceSearch({ onResult }))
    await act(async () => {
      await result.current.start()
    })

    act(() => {
      vi.advanceTimersByTime(30000)
    })

    expect(mockRecognition.instance.stop).toHaveBeenCalled()
  })

  it('handles not-allowed error', async () => {
    const onResult = vi.fn()
    const onError = vi.fn()
    const { result } = renderHook(() => useVoiceSearch({ onResult, onError }))
    await act(async () => {
      await result.current.start()
    })

    act(() => {
      mockRecognition.handlers.onerror?.({ error: 'not-allowed', message: 'Permission denied' })
    })

    expect(result.current.state).toBe('error')
    expect(onError).toHaveBeenCalledWith(expect.objectContaining({ code: 'not-allowed' }))
  })

  it('handles network error', async () => {
    const onResult = vi.fn()
    const onError = vi.fn()
    const { result } = renderHook(() => useVoiceSearch({ onResult, onError }))
    await act(async () => {
      await result.current.start()
    })

    act(() => {
      mockRecognition.handlers.onerror?.({ error: 'network', message: 'Network error' })
    })

    expect(onError).toHaveBeenCalledWith(expect.objectContaining({ code: 'network' }))
  })

  it('resets state on reset()', async () => {
    const onResult = vi.fn()
    const { result } = renderHook(() => useVoiceSearch({ onResult }))
    await act(async () => {
      await result.current.start()
    })

    act(() => {
      mockRecognition.handlers.onerror?.({ error: 'not-allowed', message: 'err' })
    })

    act(() => {
      result.current.reset()
    })
    expect(result.current.state).toBe('idle')
    expect(result.current.error).toBeNull()
  })

  it('cleans up on unmount', async () => {
    const onResult = vi.fn()
    const { result, unmount } = renderHook(() => useVoiceSearch({ onResult }))
    await act(async () => {
      await result.current.start()
    })

    unmount()
    expect(mockRecognition.instance.stop).toHaveBeenCalled()
  })

  it('returns error when SpeechRecognition is not supported', async () => {
    delete (window as unknown as Record<string, unknown>).SpeechRecognition
    const onResult = vi.fn()
    const onError = vi.fn()
    const { result } = renderHook(() => useVoiceSearch({ onResult, onError }))
    await act(async () => {
      await result.current.start()
    })

    expect(result.current.state).toBe('error')
    expect(onError).toHaveBeenCalled()
  })
})
