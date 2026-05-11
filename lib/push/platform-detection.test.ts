import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { type PlatformInfo, detectPlatform } from './platform-detection'

function assertPlatform(result: PlatformInfo | null): PlatformInfo {
  expect(result).not.toBeNull()
  // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
  return result!
}

// Helper to mock window/navigator for each test case
function mockBrowser(
  ua: string,
  opts: {
    maxTouchPoints?: number
    standalone?: boolean
    displayModeStandalone?: boolean
    hasPushApis?: boolean
  } = {},
) {
  const {
    maxTouchPoints = 0,
    standalone = false,
    displayModeStandalone = false,
    hasPushApis = true,
  } = opts

  const matchMediaMock = vi.fn((query: string) => ({
    matches: query === '(display-mode: standalone)' ? displayModeStandalone : false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }))

  Object.defineProperty(global, 'window', {
    value: {
      matchMedia: matchMediaMock,
      ...(hasPushApis ? { PushManager: {}, Notification: { permission: 'default' } } : {}),
    },
    writable: true,
    configurable: true,
  })

  Object.defineProperty(global, 'navigator', {
    value: {
      userAgent: ua,
      maxTouchPoints,
      standalone,
      ...(hasPushApis ? { serviceWorker: {} } : {}),
    },
    writable: true,
    configurable: true,
  })

  if (hasPushApis) {
    Object.defineProperty(global, 'Notification', {
      value: { permission: 'default' },
      writable: true,
      configurable: true,
    })
  } else {
    Object.defineProperty(global, 'Notification', {
      value: undefined,
      writable: true,
      configurable: true,
    })
  }
}

const UA = {
  iphoneIos17Safari:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
  iphoneIos16Safari:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 16_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.4 Mobile/15E148 Safari/604.1',
  iphoneIos15Safari:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 15_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.0 Mobile/15E148 Safari/604.1',
  ipadSafari:
    'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
  ipadOs13Plus:
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15',
  chromeAndroid:
    'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36',
  firefoxAndroid:
    'Mozilla/5.0 (Android 13; Mobile; rv:121.0) Gecko/121.0 Firefox/121.0',
  desktopChrome:
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  desktopFirefox:
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:121.0) Gecko/121.0 Firefox/121.0',
  desktopEdge:
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 Edg/120.0.0.0',
  samsung:
    'Mozilla/5.0 (Linux; Android 13; SM-G998B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/21.0 Chrome/110.0.5481.154 Mobile Safari/537.36',
  facebookIabIos:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [FBAN/FBIOS;FBDV/iPhone14,3;FBMD/iPhone;FBSN/iOS;FBSV/17.0;FBSS/3;FBID/phone;FBLC/fr_FR;FBOP/5]',
  instagramIabIos:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 311.0.0.31.113 (iPhone14,3; iOS 17_0; fr_FR; fr-FR;)',
  tiktokIabIos:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 TikTok/26.8.0 (iPhone; iOS 17.0; Scale/3.00)',
  criosIphone:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/120.0.6099.119 Mobile/15E148 Safari/604.1',
  iphonePwaSafari:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
}

describe('detectPlatform', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('returns null on server (no window)', () => {
    const originalWindow = global.window
    Object.defineProperty(global, 'window', { value: undefined, writable: true, configurable: true })
    expect(detectPlatform()).toBeNull()
    Object.defineProperty(global, 'window', { value: originalWindow, writable: true, configurable: true })
  })

  it('iPhone iOS 17 Safari — isIos, not standalone, not IAB, no push support', () => {
    mockBrowser(UA.iphoneIos17Safari, { maxTouchPoints: 5 })
    const info = assertPlatform(detectPlatform())
    expect(info.isIos).toBe(true)
    expect(info.isAndroid).toBe(false)
    expect(info.isStandalone).toBe(false)
    expect(info.isInAppBrowser).toBe(false)
    expect(info.supportsPush).toBe(false)
    expect(info.supportsPushAfterInstall).toBe(true) // iOS 17 >= 16
    expect(info.browser).toBe('safari')
    expect(info.iosVersion).toBe(17)
  })

  it('iPhone iOS 16.4 — supportsPushAfterInstall=true', () => {
    mockBrowser(UA.iphoneIos16Safari)
    const info = assertPlatform(detectPlatform())
    expect(info.isIos).toBe(true)
    expect(info.iosVersion).toBe(16)
    expect(info.supportsPushAfterInstall).toBe(true)
  })

  it('iPhone iOS 15 — supportsPushAfterInstall=false (too old)', () => {
    mockBrowser(UA.iphoneIos15Safari)
    const info = assertPlatform(detectPlatform())
    expect(info.isIos).toBe(true)
    expect(info.iosVersion).toBe(15)
    expect(info.supportsPushAfterInstall).toBe(false)
  })

  it('iPad old UA — isIos=true', () => {
    mockBrowser(UA.ipadSafari, { maxTouchPoints: 5 })
    const info = assertPlatform(detectPlatform())
    expect(info.isIos).toBe(true)
    expect(info.iosVersion).toBe(17)
  })

  it('iPadOS 13+ (Macintosh UA + touch) — isIos=true', () => {
    mockBrowser(UA.ipadOs13Plus, { maxTouchPoints: 5 })
    const info = assertPlatform(detectPlatform())
    expect(info.isIos).toBe(true)
    expect(info.isAndroid).toBe(false)
  })

  it('iPadOS 13+ without touch — isIos=false (actual desktop Mac)', () => {
    mockBrowser(UA.ipadOs13Plus, { maxTouchPoints: 0 })
    const info = assertPlatform(detectPlatform())
    expect(info.isIos).toBe(false)
  })

  it('iPhone in standalone mode (display-mode) — supportsPush=true, isStandalone=true', () => {
    mockBrowser(UA.iphonePwaSafari, { displayModeStandalone: true })
    const info = assertPlatform(detectPlatform())
    expect(info.isIos).toBe(true)
    expect(info.isStandalone).toBe(true)
    expect(info.supportsPush).toBe(true)
  })

  it('iPhone in standalone via navigator.standalone — isStandalone=true', () => {
    mockBrowser(UA.iphonePwaSafari, { standalone: true })
    const info = assertPlatform(detectPlatform())
    expect(info.isStandalone).toBe(true)
  })

  it('Chrome Android — isAndroid=true, not iOS, push supported', () => {
    mockBrowser(UA.chromeAndroid)
    const info = assertPlatform(detectPlatform())
    expect(info.isAndroid).toBe(true)
    expect(info.isIos).toBe(false)
    expect(info.supportsPush).toBe(true)
    expect(info.browser).toBe('chrome')
    expect(info.iosVersion).toBeNull()
  })

  it('Firefox Android — browser=firefox', () => {
    mockBrowser(UA.firefoxAndroid)
    const info = assertPlatform(detectPlatform())
    expect(info.isAndroid).toBe(true)
    expect(info.browser).toBe('firefox')
  })

  it('Desktop Chrome — not iOS, not Android, push supported', () => {
    mockBrowser(UA.desktopChrome)
    const info = assertPlatform(detectPlatform())
    expect(info.isIos).toBe(false)
    expect(info.isAndroid).toBe(false)
    expect(info.supportsPush).toBe(true)
    expect(info.browser).toBe('chrome')
  })

  it('Desktop Edge — browser=edge', () => {
    mockBrowser(UA.desktopEdge)
    const info = assertPlatform(detectPlatform())
    expect(info.browser).toBe('edge')
  })

  it('Samsung Browser — browser=samsung', () => {
    mockBrowser(UA.samsung)
    const info = assertPlatform(detectPlatform())
    expect(info.browser).toBe('samsung')
    expect(info.isAndroid).toBe(true)
  })

  it('Facebook IAB iOS — isInAppBrowser=true, isIos=true', () => {
    mockBrowser(UA.facebookIabIos, { maxTouchPoints: 5 })
    const info = assertPlatform(detectPlatform())
    expect(info.isIos).toBe(true)
    expect(info.isInAppBrowser).toBe(true)
    // FBAN UA has no "Safari/" suffix
    expect(info.browser).toBe('other')
  })

  it('Instagram IAB iOS — isInAppBrowser=true', () => {
    mockBrowser(UA.instagramIabIos, { maxTouchPoints: 5 })
    const info = assertPlatform(detectPlatform())
    expect(info.isInAppBrowser).toBe(true)
    expect(info.isIos).toBe(true)
  })

  it('TikTok IAB iOS — isInAppBrowser=true', () => {
    mockBrowser(UA.tiktokIabIos, { maxTouchPoints: 5 })
    const info = assertPlatform(detectPlatform())
    expect(info.isInAppBrowser).toBe(true)
  })

  it('Chrome iOS (CriOS) — isIos=true, browser=chrome', () => {
    mockBrowser(UA.criosIphone, { maxTouchPoints: 5 })
    const info = assertPlatform(detectPlatform())
    expect(info.isIos).toBe(true)
    expect(info.browser).toBe('chrome')
  })

  it('No push APIs — supportsPush=false, supportsPushAfterInstall=false', () => {
    mockBrowser(UA.desktopChrome, { hasPushApis: false })
    const info = assertPlatform(detectPlatform())
    expect(info.supportsPush).toBe(false)
    expect(info.supportsPushAfterInstall).toBe(false)
  })

  it('Desktop Firefox — browser=firefox', () => {
    mockBrowser(UA.desktopFirefox)
    const info = assertPlatform(detectPlatform())
    expect(info.browser).toBe('firefox')
    expect(info.isIos).toBe(false)
    expect(info.isAndroid).toBe(false)
  })
})
