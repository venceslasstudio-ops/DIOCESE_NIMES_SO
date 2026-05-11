/**
 * SSR-safe platform detection helper.
 * Returns null on the server (typeof window === 'undefined').
 *
 * iOS Web Push is only available in a PWA installed on the home screen (iOS 16.4+).
 * This helper drives the <IosInstallPrompt> and <InAppBrowserWarning> components.
 */

export interface PlatformInfo {
  isIos: boolean
  isAndroid: boolean
  isStandalone: boolean
  isInAppBrowser: boolean
  supportsPush: boolean
  supportsPushAfterInstall: boolean
  browser: 'safari' | 'chrome' | 'firefox' | 'edge' | 'samsung' | 'other'
  iosVersion: number | null
}

function parseIosVersion(ua: string): number | null {
  const match = /OS (\d+)_/.exec(ua)
  return match ? parseInt(match[1] ?? '0', 10) : null
}

function detectBrowser(ua: string): PlatformInfo['browser'] {
  if (/SamsungBrowser/i.test(ua)) return 'samsung'
  if (/Edg\//i.test(ua)) return 'edge'
  if (/Firefox\//i.test(ua)) return 'firefox'
  // Chrome on iOS shows "CriOS"; Chrome on Android shows "Chrome"
  if (/CriOS|Chrome\//i.test(ua) && !/Chromium/i.test(ua)) return 'chrome'
  if (/Safari\//i.test(ua)) return 'safari'
  return 'other'
}

export function detectPlatform(): PlatformInfo | null {
  if (typeof window === 'undefined') return null

  const ua = navigator.userAgent

  // iOS: classic UA + iPadOS 13+ masquerades as macOS with touch
  const isIpadOs13Plus = /Macintosh/i.test(ua) && navigator.maxTouchPoints > 1
  const isIos = /iPad|iPhone|iPod/.test(ua) || isIpadOs13Plus

  const isAndroid = /Android/i.test(ua)

  // Standalone = PWA installed on home screen
  const isStandalone =
    (typeof window.matchMedia === 'function' &&
      window.matchMedia('(display-mode: standalone)').matches) ||
    ('standalone' in navigator &&
      (navigator as unknown as { standalone?: boolean }).standalone === true)

  // In-app browser: Facebook, Instagram, TikTok, LINE — install is impossible from there
  const isInAppBrowser = /(FBAN|FBAV|Instagram|TikTok|Line)/i.test(ua)

  const iosVersion = isIos ? parseIosVersion(ua) : null

  // Push is supported if all three APIs are present AND either not iOS or is standalone
  const hasPushApis =
    'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
  const supportsPush = hasPushApis && (!isIos || isStandalone)

  // Push becomes available after install on iOS 16.4+ or any Chromium browser
  const supportsPushAfterInstall =
    (!isIos && hasPushApis) || (isIos && iosVersion !== null && iosVersion >= 16)

  const browser = detectBrowser(ua)

  return {
    isIos,
    isAndroid,
    isStandalone,
    isInAppBrowser,
    supportsPush,
    supportsPushAfterInstall,
    browser,
    iosVersion,
  }
}
