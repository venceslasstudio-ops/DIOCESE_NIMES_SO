'use client'

import { useEffect, useRef, useState } from 'react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { createBrowserClient } from '@/lib/supabase/client'

type State = 'idle' | 'loading' | 'sent' | 'error'

interface LoginFormProps {
  next?: string
  initialError?: string
  privacyUrl: string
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
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 24 24"
      className="h-5 w-5"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        fill="#4285F4"
      />
      <path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        fill="#34A853"
      />
      <path
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        fill="#EA4335"
      />
    </svg>
  )
}

export function LoginForm({ next, initialError, privacyUrl }: LoginFormProps) {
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

  if (state === 'sent') {
    return (
      <div className="space-y-4 text-center">
        <div role="status" aria-live="polite" className="sr-only">
          {`Email envoyé à ${email} — vérifiez votre boîte de réception.`}
        </div>
        <div className="text-4xl" aria-hidden="true">
          ✉️
        </div>
        <p className="font-medium text-[var(--color-text-primary)]">
          Email envoyé à <span className="text-[var(--color-primary)]">{email}</span>
        </p>
        <p className="text-sm text-[var(--color-text-primary)]/70">
          Vérifiez votre boîte de réception et cliquez sur le lien.
        </p>
        <div className="flex flex-col gap-2 pt-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleReset}
            className="text-[var(--color-text-primary)]/70"
          >
            Mauvaise adresse ? Recommencer
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={resendCountdown > 0}
            onClick={() => {
              void handleResend()
            }}
            className="text-[var(--color-text-primary)]/70"
          >
            {resendCountdown > 0 ? `Renvoyer dans ${String(resendCountdown)}s` : 'Renvoyer le lien'}
          </Button>
        </div>
      </div>
    )
  }

  const liveMessage = state === 'error' && errorMsg ? errorMsg : ''

  return (
    <div className="space-y-5" data-sensitive>
      <p role="status" aria-live="polite" className="sr-only">
        {liveMessage}
      </p>

      <Button
        type="button"
        variant="outline"
        className="flex h-12 w-full items-center justify-center gap-3 border-[var(--color-border)] text-sm font-medium"
        onClick={() => {
          void handleGoogle()
        }}
        disabled={state === 'loading'}
        aria-label="Se connecter avec Google"
      >
        <GoogleIcon />
        Continuer avec Google
      </Button>

      <div className="relative flex items-center gap-3">
        <div className="h-px flex-1 bg-[var(--color-border)]/40" />
        <span className="text-xs text-[var(--color-text-primary)]/50" aria-hidden="true">
          ou
        </span>
        <div className="h-px flex-1 bg-[var(--color-border)]/40" />
      </div>

      <form
        onSubmit={(e) => {
          void handleMagicLink(e)
        }}
        noValidate
        className="space-y-4"
      >
        <div className="space-y-1.5">
          <Label htmlFor="email-connexion" className="text-sm text-[var(--color-text-primary)]">
            Adresse email
          </Label>
          <Input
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
            className="h-12 border-[var(--color-border)] bg-[var(--color-background)] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-primary)]/40"
          />
          {state === 'error' && errorMsg ? (
            <p id="login-error" role="alert" className="text-xs text-red-400">
              {errorMsg}
            </p>
          ) : null}
        </div>

        <Button
          type="submit"
          className="h-12 w-full bg-[var(--color-primary)] text-[var(--color-background)] hover:bg-[var(--color-primary)]/90"
          disabled={state === 'loading'}
        >
          {state === 'loading' ? 'Envoi…' : 'Recevoir un lien de connexion'}
        </Button>
      </form>

      <div className="text-center">
        <Dialog>
          <DialogTrigger asChild>
            <button
              type="button"
              className="text-sm text-[var(--color-primary)] underline-offset-2 hover:underline"
            >
              Pourquoi se connecter ?
            </button>
          </DialogTrigger>
          <DialogContent className="max-w-sm">
            <DialogHeader>
              <DialogTitle>Pourquoi créer un compte ?</DialogTitle>
            </DialogHeader>
            <div className="space-y-3 text-sm text-[var(--color-text-primary)]/80">
              <p>En vous connectant, vous pouvez :</p>
              <ul className="list-inside list-disc space-y-1.5 pl-1">
                <li>Recevoir les annonces de votre paroisse</li>
                <li>Commenter et réagir aux publications</li>
                <li>Envoyer des intentions de prière</li>
                <li>Vous inscrire aux événements</li>
                <li>Proposer des annonces (bénévolat, objets…)</li>
              </ul>
              <p className="text-xs text-[var(--color-text-primary)]/50">
                Votre compte reste confidentiel. Consultez notre{' '}
                <a
                  href={privacyUrl}
                  className="text-[var(--color-primary)] underline-offset-2 hover:underline"
                >
                  politique de confidentialité
                </a>
                .
              </p>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  )
}
