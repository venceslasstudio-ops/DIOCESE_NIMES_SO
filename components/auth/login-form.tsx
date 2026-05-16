'use client'

import { useEffect, useRef, useState } from 'react'

import { IconMail, IconSparkles } from '@/components/design-system/primitives'
import { createBrowserClient } from '@/lib/supabase/client'

type State = 'idle' | 'loading' | 'sent' | 'error'

interface LoginFormProps {
  next?: string
  initialError?: string
  privacyUrl: string
  cguUrl: string
}

function sanitizeNext(next: string | undefined): string {
  if (!next) return '/'
  if (next.startsWith('/') && !next.startsWith('//') && !next.startsWith('/\\')) {
    return next
  }
  return '/'
}

function GoogleIcon() {
  return (
    <svg aria-hidden="true" focusable="false" width={18} height={18} viewBox="0 0 18 18">
      <path
        fill="#4285F4"
        d="M17.6 9.2c0-.6 0-1.2-.2-1.8H9v3.4h4.8c-.2 1.1-.8 2-1.8 2.6v2.2h2.9c1.7-1.6 2.7-3.9 2.7-6.4z"
      />
      <path
        fill="#34A853"
        d="M9 18c2.4 0 4.5-.8 6-2.2l-2.9-2.2c-.8.5-1.8.9-3.1.9-2.4 0-4.4-1.6-5.1-3.8H.9V13a9 9 0 0 0 8.1 5z"
      />
      <path
        fill="#FBBC05"
        d="M3.9 10.7A5.4 5.4 0 0 1 3.6 9c0-.6.1-1.2.3-1.7V5h-3A9 9 0 0 0 0 9c0 1.5.3 2.8.9 4z"
      />
      <path
        fill="#EA4335"
        d="M9 3.6c1.3 0 2.5.5 3.5 1.4l2.6-2.6A9 9 0 0 0 .9 5l3 2.3C4.6 5.2 6.6 3.6 9 3.6z"
      />
    </svg>
  )
}

export function LoginForm({ next, initialError, privacyUrl, cguUrl }: LoginFormProps) {
  const safeNext = sanitizeNext(next)
  const callbackBase = typeof window !== 'undefined' ? window.location.origin : ''
  const redirectTo = `${callbackBase}/auth/callback?next=${encodeURIComponent(safeNext)}`

  const [email, setEmail] = useState('')
  const [state, setState] = useState<State>(initialError ? 'error' : 'idle')
  const [errorMsg, setErrorMsg] = useState(
    initialError ? 'Une erreur est survenue. Veuillez réessayer.' : '',
  )
  const [resendCountdown, setResendCountdown] = useState(0)
  const emailRef = useRef<HTMLInputElement>(null)
  const resendTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const supabase = createBrowserClient()

  useEffect(() => {
    return () => {
      if (resendTimerRef.current !== null) clearInterval(resendTimerRef.current)
    }
  }, [])

  function startResendCountdown() {
    if (resendTimerRef.current !== null) clearInterval(resendTimerRef.current)
    setResendCountdown(60)
    resendTimerRef.current = setInterval(() => {
      setResendCountdown((c) => {
        if (c <= 1) {
          if (resendTimerRef.current !== null) clearInterval(resendTimerRef.current)
          resendTimerRef.current = null
          return 0
        }
        return c - 1
      })
    }, 1000)
  }

  async function handleMagicLink(e: React.SyntheticEvent) {
    e.preventDefault()
    if (!email.trim()) {
      setErrorMsg('Veuillez entrer votre adresse email.')
      setState('error')
      return
    }
    setState('loading')
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: {
        emailRedirectTo: redirectTo,
        shouldCreateUser: true,
      },
    })
    if (error) {
      setErrorMsg(error.message)
      setState('error')
      return
    }
    setState('sent')
    startResendCountdown()
  }

  async function handleGoogle() {
    setState('loading')
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo },
    })
    if (error) {
      setErrorMsg(error.message)
      setState('error')
    }
  }

  function handleReset() {
    setState('idle')
    setEmail('')
    setErrorMsg('')
    setResendCountdown(0)
    setTimeout(() => {
      emailRef.current?.focus()
    }, 50)
  }

  async function handleResend() {
    if (resendCountdown > 0) return
    setState('loading')
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: redirectTo },
    })
    if (error) {
      setErrorMsg(error.message)
      setState('error')
      return
    }
    setState('sent')
    startResendCountdown()
  }

  // ── Sent state ──────────────────────────────────────────────
  if (state === 'sent') {
    return (
      <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div role="status" aria-live="polite" className="sr-only">
          {`Email envoyé à ${email} — vérifiez votre boîte de réception.`}
        </div>
        <div style={{ fontSize: 40 }} aria-hidden="true">
          ✉️
        </div>
        <p style={{ fontWeight: 500, color: 'var(--c-text)' }}>
          Email envoyé à <span style={{ color: 'var(--c-primary)' }}>{email}</span>
        </p>
        <p style={{ fontSize: 14, color: 'var(--c-text-muted)', lineHeight: 1.55 }}>
          Vérifiez votre boîte de réception et cliquez sur le lien.
        </p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingTop: 8 }}>
          <button
            type="button"
            onClick={handleReset}
            style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              fontSize: 14,
              color: 'var(--c-text-muted)',
              padding: '6px 0',
            }}
          >
            Mauvaise adresse ? Recommencer
          </button>
          <button
            type="button"
            disabled={resendCountdown > 0}
            onClick={() => {
              void handleResend()
            }}
            style={{
              background: 'transparent',
              border: 'none',
              cursor: resendCountdown > 0 ? 'default' : 'pointer',
              fontSize: 14,
              color: resendCountdown > 0 ? 'var(--c-text-faint)' : 'var(--c-text-muted)',
              padding: '6px 0',
            }}
          >
            {resendCountdown > 0 ? `Renvoyer dans ${String(resendCountdown)}s` : 'Renvoyer le lien'}
          </button>
        </div>
      </div>
    )
  }

  // ── Idle / loading / error state ────────────────────────────
  const liveMessage = state === 'error' && errorMsg ? errorMsg : ''

  return (
    <div data-sensitive style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <p role="status" aria-live="polite" className="sr-only">
        {liveMessage}
      </p>

      {/* Email field */}
      <label
        htmlFor="email-connexion"
        style={{
          fontSize: 12,
          fontWeight: 500,
          color: 'var(--c-text-secondary)',
          letterSpacing: '0.04em',
        }}
      >
        Adresse email
      </label>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          border: '1px solid var(--c-border-strong)',
          borderRadius: 'var(--r-3)',
          padding: '14px 14px',
          background: 'var(--c-surface)',
        }}
      >
        <IconMail size={18} color="var(--c-text-muted)" />
        <input
          ref={emailRef}
          id="email-connexion"
          type="email"
          name="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value)
          }}
          placeholder="vous@exemple.fr"
          autoComplete="email"
          inputMode="email"
          required
          aria-required="true"
          aria-describedby={state === 'error' ? 'login-error' : undefined}
          aria-invalid={state === 'error'}
          disabled={state === 'loading'}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void handleMagicLink(e)
          }}
          style={{
            flex: 1,
            border: 'none',
            outline: 'none',
            fontSize: 15,
            color: 'var(--c-text)',
            background: 'transparent',
            fontFamily: 'var(--ff-ui)',
          }}
        />
      </div>

      {state === 'error' && errorMsg ? (
        <p
          id="login-error"
          role="alert"
          style={{ fontSize: 12, color: '#b83b3b', margin: '2px 0 0' }}
        >
          {errorMsg}
        </p>
      ) : null}

      {/* Magic link CTA */}
      <button
        type="button"
        onClick={(e) => {
          void handleMagicLink(e)
        }}
        disabled={state === 'loading'}
        style={{
          marginTop: 4,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          width: '100%',
          padding: '14px 20px',
          borderRadius: 'var(--r-3)',
          border: 'none',
          background: 'var(--c-secondary)',
          color: '#fff',
          fontSize: 15,
          fontWeight: 600,
          fontFamily: 'var(--ff-ui)',
          cursor: state === 'loading' ? 'wait' : 'pointer',
          opacity: state === 'loading' ? 0.7 : 1,
          transition: 'opacity 0.15s',
        }}
        aria-label="Recevoir un lien magique par email"
      >
        <IconSparkles size={18} color="#fff" />
        {state === 'loading' ? 'Envoi…' : 'Recevoir un lien magique'}
      </button>

      {/* Divider */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          color: 'var(--c-text-faint)',
          margin: '4px 0',
        }}
      >
        <div style={{ flex: 1, height: 1, background: 'var(--c-divider)' }} />
        <span
          style={{ fontSize: 11, letterSpacing: '0.12em', textTransform: 'uppercase' }}
          aria-hidden="true"
        >
          ou
        </span>
        <div style={{ flex: 1, height: 1, background: 'var(--c-divider)' }} />
      </div>

      {/* Google button */}
      <button
        type="button"
        onClick={() => {
          void handleGoogle()
        }}
        disabled={state === 'loading'}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 10,
          width: '100%',
          padding: '14px 20px',
          borderRadius: 'var(--r-3)',
          border: '1px solid var(--c-border-strong)',
          background: 'var(--c-surface)',
          color: 'var(--c-text)',
          fontSize: 15,
          fontWeight: 500,
          fontFamily: 'var(--ff-ui)',
          cursor: state === 'loading' ? 'wait' : 'pointer',
          opacity: state === 'loading' ? 0.7 : 1,
          transition: 'opacity 0.15s',
        }}
        aria-label="Se connecter avec Google"
      >
        <GoogleIcon />
        Continuer avec Google
      </button>

      {/* Apple footnote */}
      <p
        style={{
          fontSize: 12,
          color: 'var(--c-text-faint)',
          textAlign: 'center',
          marginTop: 4,
        }}
      >
        Apple plus tard.
      </p>

      {/* Footer links */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'center',
          gap: 18,
          fontSize: 11.5,
          color: 'var(--c-text-muted)',
          marginTop: 8,
        }}
      >
        <a
          href={privacyUrl}
          style={{ color: 'inherit', textDecoration: 'underline', textUnderlineOffset: 3 }}
        >
          Confidentialité
        </a>
        <span aria-hidden="true">·</span>
        <a
          href={cguUrl}
          style={{ color: 'inherit', textDecoration: 'underline', textUnderlineOffset: 3 }}
        >
          CGU
        </a>
      </div>
    </div>
  )
}
