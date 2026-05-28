'use server'

import { z } from 'zod'

import { createServerClient } from '@/lib/supabase/server'
import { getEnv } from '@/lib/env'

import type { LoginState } from './state'

const EmailSchema = z.string().email({ message: 'Adresse e-mail invalide.' })

/**
 * Server Action : envoie un magic link à l'email fourni.
 * Compatible avec React 19 `useActionState`.
 *
 * Côté paroissien, on autorise la création de comptes (`shouldCreateUser` par
 * défaut à true) : un fidèle qui se logue pour la première fois reçoit son
 * lien sans inscription préalable. La ligne `utilisateurs` (Payload) est
 * upsertée au callback si la clé service est dispo, sinon ce sera fait
 * paresseusement plus tard.
 */
export async function requestMagicLink(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const rawEmail = (formData.get('email') ?? '').toString().trim()
  const parsed = EmailSchema.safeParse(rawEmail)
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Email invalide.',
      email: rawEmail,
    }
  }
  const email = parsed.data

  try {
    const env = getEnv()
    const supabase = await createServerClient()
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: `${env.NEXT_PUBLIC_SITE_URL}/callback`,
      },
    })
    if (error) {
      // eslint-disable-next-line no-console
      console.error('[paroissien/login] signInWithOtp error', error)
      return { ok: false, error: error.message, email }
    }
    return { ok: true, error: null, email }
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('[paroissien/login] unexpected error', err)
    return {
      ok: false,
      error: 'Erreur serveur. Réessayez dans un instant.',
      email,
    }
  }
}
