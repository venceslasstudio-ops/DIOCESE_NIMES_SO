'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import type { NextMassInfo } from '../../lib/horaires/types'

interface NextMassCountdownProps {
  initial: NextMassInfo | null
  locale?: 'fr-FR'
  /** Détection iOS côté serveur pour le scheme maps:// */
  isIOS?: boolean
}

interface CountdownParts {
  text: string
  level: 'days' | 'hours' | 'minutes' | 'seconds'
}

type AnnounceLevel = 'none' | '1h' | '30min' | '5min' | 'en-cours'

const MASSE_DUREE_MS = 75 * 60_000
const IMMINENT_MS = 90 * 60_000

function parseTarget(iso: string): number {
  // Gère les offsets explicites ("+02:00")
  const plain = iso.replace(/([+-]\d{2}):(\d{2})$/, '$1$2')
  return new Date(plain).getTime()
}

/** Retourne les composantes year/month/day d'une date en Europe/Paris. */
function getParisDateParts(d: Date): { year: number; month: number; day: number } {
  const fmt = new Intl.DateTimeFormat('fr-FR', {
    timeZone: 'Europe/Paris',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
  const parts = fmt.formatToParts(d)
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? '0')
  return { year: get('year'), month: get('month'), day: get('day') }
}

function formatCountdown(diffMs: number): CountdownParts {
  if (diffMs <= 0) {
    return { text: 'Messe en cours', level: 'seconds' }
  }

  const totalSeconds = Math.floor(diffMs / 1000)
  const days = Math.floor(totalSeconds / 86_400)
  const hours = Math.floor((totalSeconds % 86_400) / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60

  if (days > 0) {
    if (days >= 7) {
      return { text: `dans ${String(days)} j`, level: 'days' }
    }
    const h = hours > 0 ? ` ${String(hours)} h` : ''
    return { text: `dans ${String(days)} j${h}`, level: 'days' }
  }

  if (hours > 0) {
    const m = minutes > 0 ? ` ${String(minutes)} min` : ''
    return { text: `dans ${String(hours)} h${m}`, level: 'hours' }
  }

  if (minutes > 0) {
    const s = seconds > 0 ? ` ${String(seconds)} s` : ''
    return { text: `dans ${String(minutes)} min${s}`, level: 'minutes' }
  }

  return { text: `dans ${String(seconds)} s`, level: 'seconds' }
}

function formatDateTimeLabel(target: number): string {
  const targetDate = new Date(target)
  const now = new Date()

  const targetParts = getParisDateParts(targetDate)
  const nowParts = getParisDateParts(now)

  const isSameDay =
    targetParts.year === nowParts.year &&
    targetParts.month === nowParts.month &&
    targetParts.day === nowParts.day

  if (isSameDay) {
    return `Aujourd'hui ${formatTime(targetDate)}`
  }

  const tomorrow = new Date(now.getTime() + 86_400_000)
  const tomorrowParts = getParisDateParts(tomorrow)
  const isTomorrow =
    targetParts.year === tomorrowParts.year &&
    targetParts.month === tomorrowParts.month &&
    targetParts.day === tomorrowParts.day

  if (isTomorrow) {
    return `Demain ${formatTime(targetDate)}`
  }

  const dayName = targetDate.toLocaleDateString('fr-FR', {
    weekday: 'long',
    timeZone: 'Europe/Paris',
  })
  return `${capitalize(dayName)} ${formatTime(targetDate)}`
}

function formatTime(d: Date): string {
  return d.toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Europe/Paris',
  })
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

function getItineraryUrl(
  lat: number | null | undefined,
  lng: number | null | undefined,
  address?: string | null,
  isIOS = false,
): string {
  const dest = lat != null && lng != null ? `${String(lat)},${String(lng)}` : address
  if (!dest) return '#'
  const encoded = encodeURIComponent(dest)
  if (isIOS) {
    return `maps://?daddr=${encoded}`
  }
  return `https://www.google.com/maps/dir/?api=1&destination=${encoded}`
}

function getAnnounceLevel(diffMs: number): AnnounceLevel {
  if (diffMs <= 0) return 'en-cours'
  if (diffMs <= 5 * 60_000) return '5min'
  if (diffMs <= 30 * 60_000) return '30min'
  if (diffMs <= 60 * 60_000) return '1h'
  return 'none'
}

export function NextMassCountdown({ initial, isIOS = false }: NextMassCountdownProps) {
  const [massInfo, setMassInfo] = useState<NextMassInfo | null>(initial)
  const [remainingMs, setRemainingMs] = useState<number>(() => {
    if (!initial) return 0
    return Math.max(0, parseTarget(initial.dateTime) - Date.now())
  })
  const lastAnnounceRef = useRef<AnnounceLevel>('none')
  const [ariaText, setAriaText] = useState<string>('')
  const refreshTriggeredRef = useRef(false)

  const target = massInfo ? parseTarget(massInfo.dateTime) : 0

  const countdown = useMemo(() => formatCountdown(remainingMs), [remainingMs])

  // Imminent recalculé côté client (peut changer sans fetch)
  const imminent = remainingMs > 0 && remainingMs <= IMMINENT_MS

  // Tick logic avec granularité adaptative
  useEffect(() => {
    if (!massInfo || target === 0) return

    let timeoutId: ReturnType<typeof setTimeout>

    const tick = () => {
      const diff = target - Date.now()

      if (diff <= -MASSE_DUREE_MS) {
        // Messe terminée → refresh une seule fois
        if (!refreshTriggeredRef.current) {
          refreshTriggeredRef.current = true
          const slug = massInfo.paroisseSlug
          fetch(`/api/horaires/next-mass?paroisse=${encodeURIComponent(slug)}`)
            .then((r): Promise<NextMassInfo | null> => r.json())
            .then((data) => {
              if (data) {
                setMassInfo(data)
                setRemainingMs(Math.max(0, parseTarget(data.dateTime) - Date.now()))
                refreshTriggeredRef.current = false
              }
            })
            .catch(() => {
              // silence
            })
        }
        return
      }

      setRemainingMs(Math.max(0, diff))

      const nextDelay = diff <= 5 * 60_000 ? 1000 : diff <= 60 * 60_000 ? 5000 : 60_000

      timeoutId = setTimeout(tick, nextDelay)
    }

    tick()
    return () => {
      clearTimeout(timeoutId)
    }
  }, [massInfo, target])

  // Aria-live : annonce uniquement aux paliers
  useEffect(() => {
    const level = getAnnounceLevel(remainingMs)
    if (level !== lastAnnounceRef.current && level !== 'none') {
      lastAnnounceRef.current = level
      setAriaText(countdown.text)
    }
  }, [remainingMs, countdown.text])

  const reducedMotion =
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

  if (!massInfo) {
    return (
      <div className="bg-card/60 flex min-h-[88px] items-center rounded-2xl border border-white/8 px-4 py-3 text-sm text-[var(--color-text-primary)]/70 backdrop-blur-sm">
        Horaires indisponibles
      </div>
    )
  }

  const dateLabel = formatDateTimeLabel(target)

  const dotColor = massInfo.couleurLiturgique ?? 'var(--color-primary)'
  const dotStyle = { backgroundColor: dotColor }

  return (
    <div className="bg-card/60 min-h-[88px] rounded-2xl border border-white/8 px-4 py-3 backdrop-blur-sm">
      <div className="flex items-center gap-2">
        <span className="inline-block h-2 w-2 rounded-full" style={dotStyle} aria-hidden="true" />
        <span className="text-xs font-medium tracking-wider text-[var(--color-text-primary)]/70 uppercase">
          Prochaine messe
        </span>
        {imminent ? (
          <span
            data-testid="badge-bientot"
            className="ml-auto inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-900/50 dark:text-amber-200"
            aria-label="Messe imminente, dans moins de 90 minutes"
          >
            Bientôt
          </span>
        ) : null}
      </div>

      <time dateTime={massInfo.dateTime} className="mt-1 block text-lg leading-tight font-bold">
        {dateLabel}
      </time>

      <div className="mt-0.5 flex items-center justify-between">
        <span
          data-testid="countdown-text"
          className={`text-sm text-[var(--color-text-primary)]/80 ${!reducedMotion ? 'transition-opacity duration-200 ease-out' : ''}`}
        >
          {countdown.text}
          {massInfo.fete ? (
            <span className="ml-1.5 text-xs text-[var(--color-text-primary)]/60">
              — {massInfo.fete}
            </span>
          ) : null}
        </span>

        {imminent ? (
          <a
            href={getItineraryUrl(
              massInfo.paroisseLat,
              massInfo.paroisseLng,
              massInfo.paroisseAdresse,
              isIOS,
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="ml-2 inline-flex items-center rounded-md bg-[var(--color-primary)]/10 px-2 py-1 text-xs font-medium text-[var(--color-primary)] hover:bg-[var(--color-primary)]/20 focus:ring-2 focus:ring-[var(--color-primary)] focus:outline-none"
            aria-label={`Ouvrir l'itinéraire vers ${massInfo.paroisseNom} dans une nouvelle application`}
          >
            Itinéraire
          </a>
        ) : null}
      </div>

      {/* Aria-live caché pour annonces de palier uniquement */}
      <span className="sr-only" aria-live="polite" aria-atomic="true">
        {ariaText}
      </span>
    </div>
  )
}
