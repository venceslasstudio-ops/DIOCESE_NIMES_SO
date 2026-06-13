'use client'

import * as React from 'react'

import { Alert, Button, FieldError, Form, Input, Label, Spinner, TextField } from '@heroui/react'

import { I } from '@/components/contributeur/icons'
import { createBrowserClient } from '@/lib/supabase/client'

type State = 'idle' | 'loading' | 'sent' | 'error'

function sanitizeNext(next: string | undefined): string {
  if (next && next.startsWith('/c') && !next.startsWith('//')) return next
  return '/c'
}

/**
 * Connexion réelle de l'espace contributeur (K3) : lien magique Supabase
 * OTP. `shouldCreateUser: false` — l'espace est réservé au staff existant,
 * un compte inconnu reçoit le même message neutre (pas d'énumération).
 */
export function ConnexionContributeurForm({ next }: { next?: string }) {
  const safeNext = sanitizeNext(next)
  const [email, setEmail] = React.useState('')
  const [state, setState] = React.useState<State>('idle')
  const [errorMsg, setErrorMsg] = React.useState('')
  const [resendIn, setResendIn] = React.useState(0)
  const timerRef = React.useRef<ReturnType<typeof setInterval> | null>(null)

  const supabase = createBrowserClient()

  React.useEffect(
    () => () => {
      if (timerRef.current !== null) clearInterval(timerRef.current)
    },
    [],
  )

  const startCountdown = () => {
    if (timerRef.current !== null) clearInterval(timerRef.current)
    setResendIn(60)
    timerRef.current = setInterval(() => {
      setResendIn((c) => {
        if (c <= 1 && timerRef.current !== null) {
          clearInterval(timerRef.current)
          timerRef.current = null
        }
        return Math.max(0, c - 1)
      })
    }, 1000)
  }

  const send = async () => {
    const trimmed = email.trim()
    if (!trimmed) {
      setErrorMsg('Veuillez entrer votre adresse email.')
      setState('error')
      return
    }
    setState('loading')
    const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`
    const { error } = await supabase.auth.signInWithOtp({
      email: trimmed,
      options: { emailRedirectTo: redirectTo, shouldCreateUser: false },
    })
    if (error && error.status !== 422) {
      // 422 = utilisateur inconnu avec shouldCreateUser:false → on affiche
      // le même écran « envoyé » qu'un succès (anti-énumération d'emails).
      setErrorMsg('L’envoi a échoué. Vérifiez votre connexion puis réessayez.')
      setState('error')
      return
    }
    setState('sent')
    startCountdown()
  }

  if (state === 'sent') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div role="status" aria-live="polite" className="sr-only">
          {`Email envoyé à ${email} — vérifiez votre boîte de réception.`}
        </div>
        <Alert status="success">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>Lien envoyé à {email.trim()}</Alert.Title>
            <Alert.Description>
              Si cette adresse correspond à un compte de l’équipe, vous recevrez un lien de
              connexion à usage unique, valable 15 minutes.
            </Alert.Description>
          </Alert.Content>
        </Alert>
        <div style={{ display: 'flex', gap: 8 }}>
          <Button
            variant="ghost"
            onPress={() => {
              setState('idle')
              setErrorMsg('')
            }}
          >
            Changer d’adresse
          </Button>
          <Button
            variant="outline"
            isDisabled={resendIn > 0}
            onPress={() => {
              void send()
            }}
          >
            {resendIn > 0 ? `Renvoyer dans ${String(resendIn)}s` : 'Renvoyer le lien'}
          </Button>
        </div>
      </div>
    )
  }

  return (
    <Form
      onSubmit={(e) => {
        e.preventDefault()
        void send()
      }}
      style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
    >
      <TextField
        name="email"
        type="email"
        value={email}
        onChange={(v) => {
          setEmail(v)
          if (state === 'error') {
            setState('idle')
            setErrorMsg('')
          }
        }}
        isRequired
        isInvalid={state === 'error'}
        isDisabled={state === 'loading'}
        fullWidth
      >
        <Label>Adresse email</Label>
        <Input
          placeholder="prenom.nom@nimes-sud.catholique.fr"
          autoComplete="email"
          inputMode="email"
        />
        {state === 'error' && errorMsg ? <FieldError>{errorMsg}</FieldError> : null}
      </TextField>

      <Button
        type="submit"
        variant="primary"
        size="lg"
        fullWidth
        isPending={state === 'loading'}
        aria-label="Recevoir un lien de connexion par email"
      >
        {state === 'loading' ? (
          <Spinner size="sm" aria-hidden="true" />
        ) : (
          <I.arrowRight size={15} aria-hidden="true" />
        )}
        {state === 'loading' ? 'Envoi en cours…' : 'Recevoir un lien de connexion'}
      </Button>
    </Form>
  )
}
