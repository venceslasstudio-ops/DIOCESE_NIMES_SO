'use server'

import { z } from 'zod'

import { createAnonClient } from '@/lib/supabase/server'
import { getCurrentUser } from '@/lib/auth/get-current-user'
import { sendContactEmail } from '@/lib/email/send-contact'
import { getEnv } from '@/lib/env'

import type { ContactState } from './state'

const ContactSchema = z.object({
  paroisseSlug: z.string().trim().min(1, 'Choisissez une paroisse.'),
  sujet: z
    .string()
    .trim()
    .min(3, 'Le sujet doit faire au moins 3 caractères.')
    .max(100, 'Le sujet ne peut pas dépasser 100 caractères.'),
  message: z
    .string()
    .trim()
    .min(20, 'Votre message doit faire au moins 20 caractères.')
    .max(1500, 'Votre message ne peut pas dépasser 1500 caractères.'),
  emailContact: z.string().trim().email('Adresse e-mail invalide.').max(254, 'E-mail trop long.'),
  telephone: z.string().trim().max(30, 'Téléphone trop long.').optional().or(z.literal('')),
  consentement: z.literal(true, {
    message: 'Vous devez accepter le traitement de votre message.',
  }),
})

/**
 * Server Action — soumet un message de contact à une paroisse.
 *
 * **IMPORTANT** : il n'existe pas de table `contacts` dans le schéma actuel.
 * Une migration Payload doit être créée pour persister ces messages. Pour
 * l'instant on se contente :
 *   1. d'envoyer un e-mail via Resend à la paroisse (si clé API configurée),
 *   2. de logguer le message côté worker pour ne rien perdre.
 *
 * TODO migration : créer une collection `Contacts` (ou `Messages`) avec :
 *   id, paroisse_id, sujet, message, email_contact, telephone, auteur_id,
 *   consentement, statut, created_at.
 */
export async function submitContact(
  _prev: ContactState,
  formData: FormData,
): Promise<ContactState> {
  const raw = {
    paroisseSlug: (formData.get('paroisseSlug') ?? '').toString(),
    sujet: (formData.get('sujet') ?? '').toString(),
    message: (formData.get('message') ?? '').toString(),
    emailContact: (formData.get('emailContact') ?? '').toString(),
    telephone: (formData.get('telephone') ?? '').toString(),
    consentement: formData.get('consentement') === 'on' || formData.get('consentement') === 'true',
  }

  const parsed = ContactSchema.safeParse(raw)
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Saisie invalide.',
      values: raw,
      emailSent: false,
    }
  }
  const { paroisseSlug, sujet, message, emailContact, telephone } = parsed.data

  // Récupère l'e-mail de la paroisse destinataire (fallback : CONTACT_FALLBACK_EMAIL).
  let paroisseEmail: string | null = null
  let paroisseNom = paroisseSlug
  try {
    const supabase = createAnonClient()
    const { data } = await supabase
      .from('paroisses')
      .select('email, nom')
      .eq('slug', paroisseSlug)
      .maybeSingle()
    if (data) {
      paroisseEmail = ((data as { email: string | null }).email ?? null) || null
      paroisseNom = ((data as { nom: string | null }).nom ?? null) || paroisseSlug
    }
  } catch (err) {
    // eslint-disable-next-line no-console
    console.warn('[paroissien/contact] paroisse lookup failed', err)
  }

  const env = getEnv()
  const fallbackEmail = env.CONTACT_FALLBACK_EMAIL ?? 'contact@nimes-sud.catholique.fr'
  const toEmail = paroisseEmail ?? fallbackEmail

  const user = await getCurrentUser()

  const bodyText = [
    `Nouveau message de contact — paroisse ${paroisseNom}`,
    '',
    `De : ${emailContact}${user?.name ? ` (${user.name})` : ''}`,
    telephone ? `Téléphone : ${telephone}` : null,
    user ? `Utilisateur connecté (id: ${user.id})` : 'Visiteur non connecté',
    '',
    `Sujet : ${sujet}`,
    '',
    '──────',
    message,
    '──────',
    '',
    'Message envoyé via la PWA paroissien — Diocèse Nîmes Sud-Ouest.',
  ]
    .filter((l): l is string => l !== null)
    .join('\n')

  // Log structuré côté worker (Cloudflare Observability).
  // eslint-disable-next-line no-console
  console.info('[paroissien/contact] message reçu', {
    paroisse: paroisseSlug,
    sujet,
    from: emailContact,
    hasPhone: !!telephone,
    userId: user?.id ?? null,
    to: toEmail,
  })

  const emailRes = await sendContactEmail({
    to: toEmail,
    replyTo: emailContact,
    subject: `[Paroisse ${paroisseNom}] ${sujet}`,
    text: bodyText,
  })

  const emailSent = 'ok' in emailRes && emailRes.ok === true

  // Si la clé Resend est configurée mais que l'envoi a échoué, on remonte
  // l'erreur à l'utilisateur — il pourra réessayer ou contacter par téléphone.
  if ('ok' in emailRes && emailRes.ok === false) {
    return {
      ok: false,
      error:
        "Le message n'a pas pu être envoyé (problème e-mail). Réessayez dans un instant ou contactez la paroisse au téléphone.",
      values: raw,
      emailSent: false,
    }
  }

  return { ok: true, error: null, values: null, emailSent }
}
