'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'

import { createServerClient } from '@/lib/supabase/server'
import { getCurrentUser } from '@/lib/auth/get-current-user'

import type { IntentionState } from './state'

const IntentionSchema = z.object({
  contenu: z
    .string()
    .trim()
    .min(10, 'Votre intention doit faire au moins 10 caractères.')
    .max(500, 'Votre intention ne peut pas dépasser 500 caractères.'),
  paroisseSlug: z
    .string()
    .trim()
    .min(1, 'Choisissez une paroisse.')
    .max(64, 'Slug de paroisse invalide.'),
  anonyme: z.boolean(),
})

/**
 * Server Action — soumet une intention de prière.
 *
 * Schéma actuel `intentions_priere` (cf. migration Payload) :
 *   id, texte, anonyme, prenom (nullable), statut, flagged_for_moderation,
 *   created_at, updated_at.
 *
 * Il n'y a PAS de colonne `paroisse_id` / `auteur_id` / `consentement` à
 * date. Le `paroisseSlug` est conservé en préfixe du texte pour ne pas le
 * perdre côté modération, sous la forme `[paroisse: slug] …`. À migrer
 * dès que la collection `IntentionsPriere` est enrichie.
 */
export async function submitIntention(
  _prev: IntentionState,
  formData: FormData,
): Promise<IntentionState> {
  const raw = {
    contenu: (formData.get('contenu') ?? '').toString(),
    paroisseSlug: (formData.get('paroisseSlug') ?? '').toString(),
    anonyme: formData.get('anonyme') === 'on' || formData.get('anonyme') === 'true',
  }

  const parsed = IntentionSchema.safeParse(raw)
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Saisie invalide.',
      values: raw,
    }
  }
  const { contenu, paroisseSlug, anonyme } = parsed.data

  const user = await getCurrentUser()
  const prenom = anonyme ? null : (user?.name ?? null)

  // On préfixe la paroisse dans le texte pour ne rien perdre tant que la
  // collection n'a pas de colonne `paroisse_id`. Les modérateurs verront
  // `[paroisse: bethleem] …`.
  const texteAvecParoisse = `[paroisse: ${paroisseSlug}] ${contenu}`

  try {
    const supabase = await createServerClient()
    const { error } = await supabase.from('intentions_priere').insert({
      texte: texteAvecParoisse,
      anonyme,
      prenom,
      statut: 'pending',
      flagged_for_moderation: false,
    })
    if (error) {
      // eslint-disable-next-line no-console
      console.error('[paroissien/intentions/submit] insert error', error)
      return {
        ok: false,
        error:
          "Nous n'avons pas pu enregistrer votre intention. Réessayez dans un instant ou contactez la paroisse.",
        values: raw,
      }
    }
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('[paroissien/intentions/submit] unexpected error', err)
    return {
      ok: false,
      error: "Erreur serveur. Votre intention n'a pas été enregistrée.",
      values: raw,
    }
  }

  revalidatePath('/prier/intentions')
  return { ok: true, error: null, values: null }
}
