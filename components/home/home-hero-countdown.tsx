'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import type { NextMassInfo } from '../../lib/horaires/types'
import { diffJoursCalendairesParis, libelleJourRelatif } from '../../lib/horaires/relative-day'

interface HomeHeroCountdownProps {
  initial: NextMassInfo | null
  isIOS?: boolean
  /**
   * Visual variant. `card` (default) keeps the original sage-on-cream
   * styling for legacy contexts. `hero` adapts to the deep-sage hero
   * surface: italic Playfair ochre countdown, white-tinted secondary text,
   * fete is suppressed (the hero is already busy).
   */
  variant?: 'card' | 'hero'
}

const MASSE_DUREE_MS = 75 * 60_000

function parseTarget(iso: string): number {
  const plain = iso.replace(/([+-]\d{2}):(\d{2})$/, '$1$2')
  return new Date(plain).getTime()
}

function formatCountdownText(diffMs: number, target: Date): string {
  if (diffMs <= 0) return 'Messe en cours'

  // Arrondi calendaire Europe/Paris (helper partagé avec la page paroisse) :
  // dès que la messe n'est pas aujourd'hui, on parle en jours calendaires
  // (« demain », « dans 2 jours ») — jamais en durée de 24 h, source du
  // « dans 1 jour » faux relevé par l'audit personas.
  const now = new Date(target.getTime() - diffMs)
  if (diffJoursCalendairesParis(now, target) >= 1) {
    return libelleJourRelatif(now, target)
  }

  const totalSeconds = Math.floor(diffMs / 1000)
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)

  if (hours > 0) {
    const m = minutes > 0 ? ` ${String(minutes)} min` : ''
    return `dans ${String(hours)} h${m}`
  }
  const seconds = totalSeconds % 60
  if (minutes > 0) {
    const s = seconds > 0 ? ` ${String(seconds)} s` : ''
    return `dans ${String(minutes)} min${s}`
  }
  return `dans ${String(seconds)} s`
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
  if (isIOS) return `maps://?daddr=${encoded}`
  return `https://www.google.com/maps/dir/?api=1&destination=${encoded}`
}

export function HomeHeroCountdown({
  initial,
  isIOS = false,
  variant = 'card',
}: HomeHeroCountdownProps) {
  const [massInfo, setMassInfo] = useState<NextMassInfo | null>(initial)
  const [remainingMs, setRemainingMs] = useState<number>(() => {
    if (!initial) return 0
    return Math.max(0, parseTarget(initial.dateTime) - Date.now())
  })
  const refreshTriggeredRef = useRef(false)

  const target = massInfo ? parseTarget(massInfo.dateTime) : 0
  const countdownText = useMemo(
    () => formatCountdownText(remainingMs, new Date(target)),
    [remainingMs, target],
  )
  const imminent = remainingMs > 0 && remainingMs <= 90 * 60_000

  useEffect(() => {
    if (!massInfo || target === 0) return

    let timeoutId: ReturnType<typeof setTimeout>

    const tick = () => {
      const diff = target - Date.now()

      if (diff <= -MASSE_DUREE_MS) {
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
            .catch(() => undefined)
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

  const isHero = variant === 'hero'

  if (!massInfo) {
    return (
      <span
        style={{
          fontSize: isHero ? 14 : 12.5,
          fontWeight: 500,
          color: 'var(--c-text-secondary)',
        }}
        aria-live="polite"
      >
        Horaires indisponibles
      </span>
    )
  }

  const fete = massInfo.fete ?? null

  return (
    <>
      {imminent ? (
        <span
          className="pulse-warm"
          aria-hidden="true"
          style={{
            display: 'inline-block',
            width: 7,
            height: 7,
            borderRadius: '50%',
            background: 'var(--c-diocese-orange)',
            marginRight: 6,
            verticalAlign: 'middle',
          }}
        />
      ) : null}
      <span
        style={{
          fontSize: isHero ? 14 : 12.5,
          fontWeight: isHero ? 600 : 500,
          // A1 — la messe imminente « réchauffe » le compteur (ambre AAA).
          color: imminent ? 'var(--c-diocese-orange)' : 'var(--c-secondary)',
        }}
        aria-live="polite"
        data-testid="hero-countdown-text"
      >
        {countdownText}
      </span>
      {!isHero ? (
        <span style={{ fontSize: 11.5, color: 'var(--c-text-muted)' }}>{fete ?? ' '}</span>
      ) : null}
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
          style={{
            fontSize: isHero ? 12 : 11,
            fontWeight: 600,
            color: 'var(--c-diocese-orange)',
            textDecoration: 'underline',
            textUnderlineOffset: 2,
            marginLeft: isHero ? 6 : 0,
          }}
          aria-label={`Itinéraire vers ${massInfo.paroisseNom}`}
        >
          Itinéraire
        </a>
      ) : null}
    </>
  )
}
