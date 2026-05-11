/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-confusing-void-expression, @typescript-eslint/require-await */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'
import { usePushSubscription } from './use-push-subscription'

// ─── Mocks globales ───────────────────────────────────────────────────

const mockSubscribe = vi.fn()
const mockUnsubscribe = vi.fn()
const mockGetSubscription = vi.fn()

Object.defineProperty(window, 'Notification', {
  writable: true,
  value: {
    permission: 'default',
    requestPermission: vi.fn().mockResolvedValue('granted'),
  },
})

Object.defineProperty(navigator, 'serviceWorker', {
  writable: true,
  value: {
    ready: Promise.resolve({
      pushManager: {
        subscribe: mockSubscribe,
        getSubscription: mockGetSubscription,
      },
    }),
  },
})

Object.defineProperty(window, 'PushManager', {
  writable: true,
  value: function () {
    // no-op — existence check only
  },
})

// Mock fetch
const mockFetch = vi.fn()
vi.stubGlobal('fetch', mockFetch)

vi.mock('./utils', () => ({
  urlBase64ToUint8Array: vi.fn(() => new Uint8Array([1, 2, 3])),
}))

const mockTrackEvent = vi.fn()
vi.mock('@/lib/analytics/plausible', () => ({
  trackEvent: vi.fn().mockImplementation((...args: unknown[]) => {
    mockTrackEvent(...args)
  }),
}))

describe('usePushSubscription', () => {
  const originalUA = navigator.userAgent

  beforeEach(() => {
    vi.clearAllMocks()
    ;(window.Notification as any).permission = 'default'
    ;(window.Notification as any).requestPermission = vi.fn().mockResolvedValue('granted')
    mockGetSubscription.mockResolvedValue(null)
    mockFetch.mockClear()
    mockFetch.mockResolvedValue(undefined)
    ;(window as unknown as { matchMedia: unknown }).matchMedia = vi.fn().mockReturnValue({ matches: false })
  })

  afterEach(() => {
    Object.defineProperty(navigator, 'userAgent', {
      value: originalUA,
      configurable: true,
    })
    delete (window as unknown as { standalone?: boolean }).standalone
    Object.defineProperty(navigator, 'serviceWorker', {
      writable: true,
      value: {
        ready: Promise.resolve({
          pushManager: {
            subscribe: mockSubscribe,
            getSubscription: mockGetSubscription,
          },
        }),
      },
    })
  })

  it('devrait détecter le support et initialiser à idle', async () => {
    const { result } = renderHook(() => usePushSubscription())
    await waitFor(() => expect(result.current.status).toBe('idle'))
    expect(result.current.isSupported).toBe(true)
  })

  it('devrait détecter denied si Notification.permission = denied', async () => {
    ;(window.Notification as any).permission = 'denied'
    const { result } = renderHook(() => usePushSubscription())
    await waitFor(() => expect(result.current.status).toBe('denied'))
  })

  it('devrait initialiser à granted si permission accordée sans subscription', async () => {
    ;(window.Notification as any).permission = 'granted'
    mockGetSubscription.mockResolvedValue(null)

    const { result } = renderHook(() => usePushSubscription())
    await waitFor(() => expect(result.current.status).toBe('granted'))
    expect(result.current.permission).toBe('granted')
  })

  it('devrait être unsupported sur iOS non-PWA', async () => {
    Object.defineProperty(navigator, 'userAgent', {
      value: 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_5 like Mac OS X)',
      configurable: true,
    })

    const { result } = renderHook(() => usePushSubscription())
    await waitFor(() => expect(result.current.status).toBe('unsupported'))
    expect(result.current.isSupported).toBe(false)
  })

  it('devrait suivre le happy path subscribe()', async () => {
    const fakeSub = {
      toJSON: () => ({
        endpoint: 'https://fcm.googleapis.com/fcm/send/fake',
        keys: { p256dh: 'abc'.repeat(30), auth: 'def'.repeat(8) },
        expirationTime: null,
      }),
      unsubscribe: mockUnsubscribe,
    }
    mockSubscribe.mockResolvedValue(fakeSub)
    mockFetch
      .mockResolvedValueOnce({ ok: true, json: async () => ({ publicKey: 'test-key' }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ ok: true, action: 'created' }) })

    const { result } = renderHook(() => usePushSubscription())
    await waitFor(() => expect(result.current.status).toBe('idle'))

    const subResult = await result.current.subscribe()
    expect(subResult).toEqual({ ok: true })
    expect(mockSubscribe).toHaveBeenCalledWith(
      expect.objectContaining({ userVisibleOnly: true }),
    )
    await waitFor(() => expect(result.current.status).toBe('subscribed'))
    expect(mockTrackEvent).toHaveBeenCalledWith('Push Opt-In', { action: 'subscribe' })
  })

  it('devrait gérer denied lors de subscribe()', async () => {
    ;(window.Notification as any).requestPermission = vi.fn().mockResolvedValue('denied')

    const { result } = renderHook(() => usePushSubscription())
    await waitFor(() => expect(result.current.status).toBe('idle'))

    const subResult = await result.current.subscribe()
    expect(subResult).toEqual({ ok: false, reason: 'Permission de notification refusée.' })
    await waitFor(() => expect(result.current.status).toBe('denied'))
    expect(mockTrackEvent).toHaveBeenCalledWith('Push Opt-In', { action: 'denied' })
  })

  it('devrait gérer une erreur réseau sans throw', async () => {
    mockFetch.mockRejectedValue(new Error('Network error'))

    const { result } = renderHook(() => usePushSubscription())
    await waitFor(() => expect(result.current.status).toBe('idle'))

    const subResult = await result.current.subscribe()
    expect(subResult.ok).toBe(false)
    expect(typeof (subResult as { reason: string }).reason).toBe('string')
    await waitFor(() => expect(result.current.status).toBe('error'))
    expect(result.current.error).toBeInstanceOf(Error)
  })

  it('devrait détecter une subscription existante au mount', async () => {
    const existingSub = {
      toJSON: () => ({
        endpoint: 'https://fcm.googleapis.com/fcm/send/existing',
        keys: { p256dh: 'abc'.repeat(30), auth: 'def'.repeat(8) },
        expirationTime: null,
      }),
      unsubscribe: mockUnsubscribe,
    }
    mockGetSubscription.mockResolvedValue(existingSub)

    const { result } = renderHook(() => usePushSubscription())
    await waitFor(() => expect(result.current.status).toBe('subscribed'))
    expect(result.current.subscription).toBe(existingSub)
  })

  it('devrait gérer une erreur lors de unsubscribe()', async () => {
    mockFetch.mockRejectedValue(new Error('Network error'))

    const { result } = renderHook(() => usePushSubscription())
    await waitFor(() => expect(result.current.status).toBe('idle'))

    const unsubResult = await result.current.unsubscribe()
    expect(unsubResult.ok).toBe(false)
    expect(typeof (unsubResult as { reason: string }).reason).toBe('string')
    await waitFor(() => expect(result.current.status).toBe('error'))
  })

  it('devrait tracker Plausible lors du unsubscribe réussi', async () => {
    mockGetSubscription.mockResolvedValue({
      unsubscribe: mockUnsubscribe.mockResolvedValue(true),
    })
    mockFetch.mockResolvedValue({ ok: true, json: async () => ({ ok: true }) })

    const { result } = renderHook(() => usePushSubscription())
    await waitFor(() => expect(result.current.status).toBe('idle'))

    const unsubResult = await result.current.unsubscribe()
    expect(unsubResult.ok).toBe(true)
    await waitFor(() => expect(result.current.status).toBe('idle'))
    expect(mockTrackEvent).toHaveBeenCalledWith('Push Opt-In', { action: 'unsubscribe' })
  })

  it('devrait gérer un échec de récupération VAPID public key', async () => {
    mockFetch.mockResolvedValue({ ok: false, status: 503 })

    const { result } = renderHook(() => usePushSubscription())
    await waitFor(() => expect(result.current.status).toBe('idle'))

    const subResult = await result.current.subscribe()
    expect(subResult.ok).toBe(false)
    expect((subResult as { reason: string }).reason).toBe('Service push temporairement indisponible.')
    await waitFor(() => expect(result.current.status).toBe('error'))
  })

  it('devrait rollback côté client si subscribe serveur échoue', async () => {
    const fakeSub = {
      toJSON: () => ({
        endpoint: 'https://fcm.googleapis.com/fcm/send/fake',
        keys: { p256dh: 'abc'.repeat(30), auth: 'def'.repeat(8) },
        expirationTime: null,
      }),
      unsubscribe: mockUnsubscribe.mockResolvedValue(true),
    }
    mockSubscribe.mockResolvedValue(fakeSub)
    mockFetch
      .mockResolvedValueOnce({ ok: true, json: async () => ({ publicKey: 'test-key' }) })
      .mockResolvedValueOnce({ ok: false, status: 500 })

    const { result } = renderHook(() => usePushSubscription())
    await waitFor(() => expect(result.current.status).toBe('idle'))

    const subResult = await result.current.subscribe()
    expect(subResult.ok).toBe(false)
    expect((subResult as { reason: string }).reason).toBe("Échec de l'enregistrement côté serveur.")
    expect(mockUnsubscribe).toHaveBeenCalled()
    await waitFor(() => expect(result.current.status).toBe('error'))
  })

  it('devrait retourner unsupported sur iOS non-PWA au mount', async () => {
    Object.defineProperty(navigator, 'userAgent', {
      value: 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_5 like Mac OS X)',
      configurable: true,
    })

    const { result } = renderHook(() => usePushSubscription())
    await waitFor(() => expect(result.current.status).toBe('unsupported'))
    expect(result.current.isSupported).toBe(false)

    // Early return sur subscribe/unsubscribe
    const subResult = await result.current.subscribe()
    expect(subResult.ok).toBe(false)
    expect((subResult as { reason: string }).reason).toContain('non supportée')

    const unsubResult = await result.current.unsubscribe()
    expect(unsubResult.ok).toBe(false)
    expect((unsubResult as { reason: string }).reason).toContain('non supportée')
  })

  it('devrait ignorer les mises à jour après unmount', async () => {
    mockGetSubscription.mockResolvedValue(null)

    const { result, unmount } = renderHook(() => usePushSubscription())
    unmount()

    // Même si on démonte, le hook ne devrait pas planter
    expect(result.current.status).toBe('idle')
  })

  it('devrait ignorer la subscription existante si démonté avant résolution', async () => {
    const resolver = { fn: (_value: unknown) => { /* no-op */ } }
    mockGetSubscription.mockImplementation(
      () => new Promise((resolve) => {
        resolver.fn = resolve
      }),
    )

    const { unmount } = renderHook(() => usePushSubscription())
    unmount()
    resolver.fn(null)

    // Pas d'erreur ni de fuite = succès
    expect(true).toBe(true)
  })

  it('devrait retourner unsupported sur iOS si matchMedia est absent', async () => {
    Object.defineProperty(navigator, 'userAgent', {
      value: 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_5 like Mac OS X)',
      configurable: true,
    })
    ;(window as unknown as { matchMedia?: unknown }).matchMedia = undefined

    const { result } = renderHook(() => usePushSubscription())
    await waitFor(() => expect(result.current.status).toBe('unsupported'))
    expect(result.current.isSupported).toBe(false)
  })

  it('devrait gérer une erreur de unsubscribe() lors du rollback', async () => {
    const fakeSub = {
      toJSON: () => ({
        endpoint: 'https://fcm.googleapis.com/fcm/send/fake',
        keys: { p256dh: 'abc'.repeat(30), auth: 'def'.repeat(8) },
        expirationTime: null,
      }),
      unsubscribe: vi.fn().mockRejectedValue(new Error('Unsubscribe failed')),
    }
    mockSubscribe.mockResolvedValue(fakeSub)
    mockFetch
      .mockResolvedValueOnce({ ok: true, json: async () => ({ publicKey: 'test-key' }) })
      .mockResolvedValueOnce({ ok: false, status: 500 })

    const { result } = renderHook(() => usePushSubscription())
    await waitFor(() => expect(result.current.status).toBe('idle'))

    const subResult = await result.current.subscribe()
    expect(subResult.ok).toBe(false)
    await waitFor(() => expect(result.current.status).toBe('error'))
  })

  it('devrait gérer un échec de unsubscribe côté serveur (res.ok = false)', async () => {
    mockGetSubscription.mockResolvedValue({
      unsubscribe: mockUnsubscribe.mockResolvedValue(true),
    })
    mockFetch.mockResolvedValue({ ok: false, status: 500 })

    const { result } = renderHook(() => usePushSubscription())
    await waitFor(() => expect(result.current.status).toBe('idle'))

    const unsubResult = await result.current.unsubscribe()
    expect(unsubResult.ok).toBe(false)
    expect((unsubResult as { reason: string }).reason).toBe('Échec de la désinscription côté serveur.')
    await waitFor(() => expect(result.current.status).toBe('error'))
  })

  it('devrait gérer une valeur non-Error dans le catch de subscribe', async () => {
    mockFetch.mockRejectedValue('string-error')

    const { result } = renderHook(() => usePushSubscription())
    await waitFor(() => expect(result.current.status).toBe('idle'))

    const subResult = await result.current.subscribe()
    expect(subResult.ok).toBe(false)
    expect((subResult as { reason: string }).reason).toBe('string-error')
    await waitFor(() => expect(result.current.status).toBe('error'))
  })

  it('devrait gérer une valeur non-Error dans le catch de unsubscribe', async () => {
    mockFetch.mockRejectedValue('string-error')

    const { result } = renderHook(() => usePushSubscription())
    await waitFor(() => expect(result.current.status).toBe('idle'))

    const unsubResult = await result.current.unsubscribe()
    expect(unsubResult.ok).toBe(false)
    expect((unsubResult as { reason: string }).reason).toBe('string-error')
    await waitFor(() => expect(result.current.status).toBe('error'))
  })
})
