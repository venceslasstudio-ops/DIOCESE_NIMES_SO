'use client'

import { useCallback, useEffect, useReducer, useRef } from 'react'
import { useRouter } from 'next/navigation'

import { trackEvent } from '@/lib/analytics/plausible'
import { OnboardingStepValeur } from './step-valeur'
import { OnboardingStepParoisse } from './step-paroisse'
import { OnboardingStepNotifs } from './step-notifs'
import { OnboardingStepLegal } from './step-legal'
import { StepProgressDots } from './step-progress-dots'
import { onboardingReducer, getInitialState, type OnboardingStep } from './onboarding-flow-reducer'
import type { ParishRadioItem } from './parish-radio-list'

interface OnboardingFlowProps {
  userId: string
  paroisses: ParishRadioItem[]
  initialStep: OnboardingStep
  cguVersion: string
  confidentialiteVersion: string
  next: string
}

export function OnboardingFlow({
  userId,
  paroisses,
  initialStep,
  cguVersion,
  confidentialiteVersion,
  next,
}: OnboardingFlowProps) {
  const router = useRouter()
  const [state, dispatch] = useReducer(onboardingReducer, getInitialState(initialStep))
  const [loading, setLoading] = useReducerLike(false)
  const [error, setError] = useReducerLike<string | null>(null)
  const startedTracked = useRef(false)
  const prefersReducedMotion =
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

  const showSkip = state.step <= 3

  useEffect(() => {
    if (!startedTracked.current) {
      startedTracked.current = true
      trackEvent('Onboarding Started')
    }
    trackEvent('Onboarding Step Reached', { step: state.step })
  }, [state.step])

  const focusHeading = useCallback(() => {
    const el = document.getElementById(`onboarding-step-${String(state.step)}-heading`)
    if (el) {
      el.tabIndex = -1
      el.focus()
    }
  }, [state.step])

  const handleNext = useCallback(() => {
    dispatch({ type: 'NEXT' })
    if (!prefersReducedMotion) {
      setTimeout(focusHeading, 300)
    } else {
      focusHeading()
    }
  }, [prefersReducedMotion, focusHeading])

  const handlePrev = useCallback(() => {
    dispatch({ type: 'PREV' })
    if (!prefersReducedMotion) {
      setTimeout(focusHeading, 300)
    } else {
      focusHeading()
    }
  }, [prefersReducedMotion, focusHeading])

  const handleSkip = useCallback(() => {
    try {
      localStorage.setItem('onboardingSkipped', userId)
    } catch {
      // ignore
    }
    trackEvent('Onboarding Skipped', { atStep: state.step })
    router.replace(next)
  }, [router, next, state.step, userId])

  const handleComplete = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/onboarding/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paroisseId: state.paroisseId,
          cguVersion,
          confidentialiteVersion,
          next,
        }),
      })
      const body = (await res.json().catch(() => ({}))) as {
        error?: string
        ok?: boolean
        redirectTo?: string
      }
      if (!res.ok) {
        throw new Error(body.error ?? "Erreur lors de l'enregistrement.")
      }
      try {
        localStorage.setItem('welcomeShown', userId)
      } catch {
        // ignore
      }
      trackEvent('Onboarding Completed', {
        paroisseChosen: state.paroisseId !== null,
        notifsEnabled: state.notifPermission === 'granted',
      })
      router.replace(body.redirectTo ?? next)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Une erreur est survenue.')
      setLoading(false)
    }
  }, [
    state.paroisseId,
    state.notifPermission,
    cguVersion,
    confidentialiteVersion,
    next,
    router,
    userId,
    setLoading,
    setError,
  ])

  const stepTitles: Record<OnboardingStep, string> = {
    1: 'Valeur',
    2: 'Paroisse',
    3: 'Notifications',
    4: 'CGU & Confidentialité',
  }

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        width: '100%',
        maxWidth: 420,
        margin: '0 auto',
        minHeight: '100%',
        background: 'var(--c-bg)',
        padding: '0 24px',
        boxSizing: 'border-box',
      }}
    >
      {/* Header: progress dots + skip */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '16px 0 8px',
        }}
      >
        <StepProgressDots current={state.step} />
        {showSkip ? (
          <button
            type="button"
            onClick={handleSkip}
            aria-label="Passer cette étape et continuer plus tard"
            style={{
              fontSize: 13,
              color: 'var(--c-text-muted)',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              padding: '4px 0',
            }}
          >
            Passer
          </button>
        ) : (
          <span style={{ visibility: 'hidden', fontSize: 13 }}>Passer</span>
        )}
      </div>

      <h1 className="sr-only">
        Onboarding — étape {state.step}/4 : {stepTitles[state.step]}
      </h1>

      {/* Slide container */}
      <div
        style={{
          flex: 1,
          position: 'relative',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <div
          style={{
            display: 'flex',
            width: '100%',
            flex: 1,
            transform: `translateX(-${String((state.step - 1) * 100)}%)`,
            transition: prefersReducedMotion
              ? undefined
              : 'transform 280ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          {([1, 2, 3, 4] as const).map((n) => (
            <div
              key={n}
              role="group"
              aria-labelledby={`onboarding-step-${String(n)}-heading`}
              aria-hidden={state.step !== n}
              inert={state.step !== n}
              style={{
                minWidth: '100%',
                display: 'flex',
                flexDirection: 'column',
                flex: 1,
              }}
            >
              <h2 id={`onboarding-step-${String(n)}-heading`} className="sr-only">
                {stepTitles[n]}
              </h2>
              {n === 1 ? (
                <OnboardingStepValeur onNext={handleNext} />
              ) : n === 2 ? (
                <OnboardingStepParoisse
                  items={paroisses}
                  selectedId={state.paroisseId}
                  onSelect={(id) => {
                    dispatch({ type: 'SET_PAROISSE', id })
                  }}
                  onNext={handleNext}
                  onPrev={handlePrev}
                />
              ) : n === 3 ? (
                <OnboardingStepNotifs
                  permission={state.notifPermission}
                  onSetPermission={(s) => {
                    dispatch({ type: 'SET_NOTIF_PERMISSION', state: s })
                  }}
                  onNext={handleNext}
                  onPrev={handlePrev}
                />
              ) : (
                <OnboardingStepLegal
                  cguVersion={cguVersion}
                  confidentialiteVersion={confidentialiteVersion}
                  cguChecked={state.cguChecked}
                  confChecked={state.confChecked}
                  onSetCgu={(v) => {
                    dispatch({ type: 'SET_CGU', checked: v })
                  }}
                  onSetConf={(v) => {
                    dispatch({ type: 'SET_CONF', checked: v })
                  }}
                  onComplete={() => {
                    void handleComplete()
                  }}
                  onPrev={handlePrev}
                  loading={loading}
                />
              )}
            </div>
          ))}
        </div>
      </div>

      {error !== null ? (
        <p
          role="alert"
          style={{
            textAlign: 'center',
            fontSize: 14,
            color: 'var(--c-urgent)',
            padding: '8px 0 16px',
          }}
        >
          {error}
        </p>
      ) : null}
    </div>
  )
}

// Minimal useState-like helper to avoid extra imports
function useReducerLike<T>(initial: T): [T, (v: T) => void] {
  const [state, dispatch] = useReducer((_prev: T, next: T) => next, initial)
  return [state, dispatch]
}
