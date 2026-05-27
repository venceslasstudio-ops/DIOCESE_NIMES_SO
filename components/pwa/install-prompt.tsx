'use client'

import { useEffect, useRef, useState } from 'react'

import { detectPlatform, type PlatformInfo } from '@/lib/push/platform-detection'

const STORAGE_KEY = 'pwa-install-prompt:dismissed-at'
const RESHOW_AFTER_MS = 7 * 24 * 60 * 60 * 1000

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
}

export function PwaInstallPrompt() {
  const [platform, setPlatform] = useState<PlatformInfo | null>(null)
  const [visible, setVisible] = useState(false)
  const [hasNativePrompt, setHasNativePrompt] = useState(false)
  const deferredPromptRef = useRef<BeforeInstallPromptEvent | null>(null)

  useEffect(() => {
    const info = detectPlatform()
    if (!info) return
    setPlatform(info)

    if (info.isStandalone || info.isInAppBrowser) return

    try {
      const raw = window.localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const dismissedAt = Number(raw)
        if (!Number.isNaN(dismissedAt) && Date.now() - dismissedAt < RESHOW_AFTER_MS) {
          return
        }
      }
    } catch {
      // localStorage unavailable — proceed
    }

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault()
      deferredPromptRef.current = e as BeforeInstallPromptEvent
      setHasNativePrompt(true)
    }
    window.addEventListener('beforeinstallprompt', handleBeforeInstall)

    const timer = window.setTimeout(() => {
      setVisible(true)
    }, 1200)

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall)
      window.clearTimeout(timer)
    }
  }, [])

  const persistDismissal = () => {
    try {
      window.localStorage.setItem(STORAGE_KEY, String(Date.now()))
    } catch {
      // ignore
    }
  }

  const close = () => {
    setVisible(false)
    persistDismissal()
  }

  const triggerNativeInstall = async () => {
    const deferred = deferredPromptRef.current
    if (!deferred) return
    try {
      await deferred.prompt()
      await deferred.userChoice
    } catch {
      // user cancelled or browser denied
    } finally {
      deferredPromptRef.current = null
      setHasNativePrompt(false)
      close()
    }
  }

  if (!visible || !platform) return null

  return (
    // Dialog overlay : click backdrop or Escape to close — standard pattern,
    // the inner card holds the actual interactive controls.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pwa-install-title"
      className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center"
      style={{
        background: 'rgba(15, 20, 17, 0.55)',
        backdropFilter: 'blur(6px)',
        WebkitBackdropFilter: 'blur(6px)',
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') close()
      }}
      tabIndex={-1}
    >
      <div
        className="w-full max-w-md rounded-t-3xl shadow-2xl sm:rounded-3xl"
        style={{
          background: '#ffffff',
          color: '#1b221c',
          border: '1px solid rgba(122, 158, 126, 0.18)',
          padding: '1.5rem',
          paddingBottom: 'calc(env(safe-area-inset-bottom) + 1.5rem)',
        }}
      >
        <div className="flex items-start gap-4">
          <picture>
            <img
              src="/icons/apple-icon-180.png"
              alt=""
              width={64}
              height={64}
              className="rounded-2xl shadow-md"
              style={{ width: 64, height: 64 }}
            />
          </picture>
          <div className="min-w-0 flex-1">
            <h2
              id="pwa-install-title"
              className="text-lg leading-tight font-semibold"
              style={{ color: '#1b221c' }}
            >
              Installer Paroisse Nîmes Sud-Ouest
            </h2>
            <p className="mt-1 text-sm" style={{ color: '#5c6b5f' }}>
              Ajoute l&apos;app à ton écran d&apos;accueil pour un accès rapide, hors-ligne et avec
              les notifications.
            </p>
          </div>
          <button
            type="button"
            aria-label="Fermer"
            onClick={close}
            className="-mt-1 -mr-1 rounded-full p-1.5 transition-opacity hover:opacity-100 focus:ring-2 focus:ring-[#7a9e7e]/50 focus:outline-none"
            style={{ color: '#5c6b5f', opacity: 0.8 }}
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {platform.isIos ? (
          <ol className="mt-5 space-y-3 text-[15px] leading-snug" style={{ color: '#1b221c' }}>
            <li className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold"
                style={{ background: '#7a9e7e', color: '#ffffff' }}
              >
                1
              </span>
              <span>
                Appuie sur l&apos;icône{' '}
                <span
                  className="inline-flex items-center justify-center align-middle"
                  style={{
                    width: 22,
                    height: 22,
                    background: '#eef3ec',
                    borderRadius: 5,
                    padding: 2,
                    verticalAlign: '-5px',
                  }}
                  aria-hidden="true"
                >
                  <svg
                    viewBox="0 0 24 24"
                    width="16"
                    height="16"
                    fill="none"
                    stroke="#1b221c"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M12 3v12" />
                    <polyline points="7 8 12 3 17 8" />
                    <path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
                  </svg>
                </span>{' '}
                <strong>Partager</strong> dans la barre de Safari.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold"
                style={{ background: '#7a9e7e', color: '#ffffff' }}
              >
                2
              </span>
              <span>
                Choisis <strong>« Sur l&apos;écran d&apos;accueil »</strong>.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold"
                style={{ background: '#7a9e7e', color: '#ffffff' }}
              >
                3
              </span>
              <span>
                Valide en haut à droite avec <strong>Ajouter</strong>.
              </span>
            </li>
          </ol>
        ) : hasNativePrompt ? (
          <p className="mt-5 text-sm" style={{ color: '#5c6b5f' }}>
            Clique sur <strong style={{ color: '#1b221c' }}>Installer</strong> pour ajouter
            l&apos;app à ton appareil en un geste.
          </p>
        ) : (
          <p className="mt-5 text-sm" style={{ color: '#5c6b5f' }}>
            Ouvre le menu de ton navigateur et choisis{' '}
            <strong style={{ color: '#1b221c' }}>Installer l&apos;application</strong> ou{' '}
            <strong style={{ color: '#1b221c' }}>Ajouter à l&apos;écran d&apos;accueil</strong>.
          </p>
        )}

        <div className="mt-6 flex gap-2">
          <button
            type="button"
            onClick={close}
            className="flex-1 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors"
            style={{
              border: '1px solid rgba(122, 158, 126, 0.35)',
              color: '#1b221c',
              background: 'transparent',
            }}
          >
            Plus tard
          </button>
          {hasNativePrompt && !platform.isIos ? (
            <button
              type="button"
              onClick={() => {
                void triggerNativeInstall()
              }}
              className="flex-1 rounded-xl px-4 py-2.5 text-sm font-semibold transition-opacity hover:opacity-90"
              style={{ background: '#7a9e7e', color: '#ffffff' }}
            >
              Installer
            </button>
          ) : null}
        </div>
      </div>
    </div>
  )
}
