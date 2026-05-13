import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import {
  isSpeechRecognitionSupported,
  isMicPermissionAvailable,
} from '@/lib/voice-search/capability'

describe('isSpeechRecognitionSupported', () => {
  it('returns false when window is undefined (SSR)', () => {
    const originalWindow = globalThis.window
    delete (globalThis as { window?: unknown }).window
    expect(isSpeechRecognitionSupported()).toBe(false)
    globalThis.window = originalWindow
  })

  it('returns true when SpeechRecognition is available', () => {
    ;(globalThis.window as unknown as Record<string, unknown>).SpeechRecognition = class {
      start() {
        /* no-op */
      }
    }
    expect(isSpeechRecognitionSupported()).toBe(true)
    delete (globalThis.window as unknown as Record<string, unknown>).SpeechRecognition
  })

  it('returns true when webkitSpeechRecognition is available', () => {
    ;(globalThis.window as unknown as Record<string, unknown>).webkitSpeechRecognition = class {
      start() {
        /* no-op */
      }
    }
    expect(isSpeechRecognitionSupported()).toBe(true)
    delete (globalThis.window as unknown as Record<string, unknown>).webkitSpeechRecognition
  })

  it('returns false when neither API is available', () => {
    delete (globalThis.window as unknown as Record<string, unknown>).SpeechRecognition
    delete (globalThis.window as unknown as Record<string, unknown>).webkitSpeechRecognition
    expect(isSpeechRecognitionSupported()).toBe(false)
  })
})

describe('isMicPermissionAvailable', () => {
  let originalPermissions: typeof navigator.permissions

  beforeEach(() => {
    originalPermissions = navigator.permissions
  })

  afterEach(() => {
    Object.defineProperty(navigator, 'permissions', {
      value: originalPermissions,
      configurable: true,
    })
  })

  it('returns unknown when navigator is undefined', async () => {
    const originalNavigator = globalThis.navigator
    delete (globalThis as { navigator?: unknown }).navigator
    const result = await isMicPermissionAvailable()
    expect(result).toBe('unknown')
    globalThis.navigator = originalNavigator
  })

  it('returns unknown when permissions API is not available', async () => {
    Object.defineProperty(navigator, 'permissions', { value: undefined, configurable: true })
    const result = await isMicPermissionAvailable()
    expect(result).toBe('unknown')
  })

  it('returns granted when microphone permission is granted', async () => {
    const mockQuery = vi.fn().mockResolvedValue({ state: 'granted' })
    Object.defineProperty(navigator, 'permissions', {
      value: { query: mockQuery },
      configurable: true,
    })
    const result = await isMicPermissionAvailable()
    expect(result).toBe('granted')
    expect(mockQuery).toHaveBeenCalledWith({ name: 'microphone' })
  })

  it('returns denied when microphone permission is denied', async () => {
    const mockQuery = vi.fn().mockResolvedValue({ state: 'denied' })
    Object.defineProperty(navigator, 'permissions', {
      value: { query: mockQuery },
      configurable: true,
    })
    const result = await isMicPermissionAvailable()
    expect(result).toBe('denied')
  })

  it('returns prompt when microphone permission is prompt', async () => {
    const mockQuery = vi.fn().mockResolvedValue({ state: 'prompt' })
    Object.defineProperty(navigator, 'permissions', {
      value: { query: mockQuery },
      configurable: true,
    })
    const result = await isMicPermissionAvailable()
    expect(result).toBe('prompt')
  })

  it('returns unknown when permissions.query throws', async () => {
    const mockQuery = vi.fn().mockRejectedValue(new Error('Not supported'))
    Object.defineProperty(navigator, 'permissions', {
      value: { query: mockQuery },
      configurable: true,
    })
    const result = await isMicPermissionAvailable()
    expect(result).toBe('unknown')
  })
})
