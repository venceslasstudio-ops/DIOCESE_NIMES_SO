'use server'

import { z } from 'zod'
import { headers } from 'next/headers'
import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { getPayload } from '@/lib/payload/getPayloadHMR'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'
import { getPlacesRestantes } from '@/lib/inscriptions/check-places'
import type { Evenement } from '@/payload-types'

const InputSchema = z.object({
  evenementId: z.string().or(z.number()),
  adultes: z.number().int().min(1).max(20),
  enfants: z.number().int().min(0).max(20),
})

export async function inscrireEvenement(
  rawInput: unknown,
): Promise<
  | { success: true; inscriptionId: string | number; emailMissing?: boolean }
  | { success: false; error: string }
> {
  const ip = (await headers()).get('cf-connecting-ip') ?? 'unknown'
  const { allowed } = await checkKVRateLimit(`inscription:${ip}`, 10, 600)
  if (!allowed) return { success: false, error: 'Trop de tentatives. Réessayez dans 10 minutes.' }

  const parsed = InputSchema.safeParse(rawInput)
  if (!parsed.success) return { success: false, error: 'Données invalides.' }

  const user = await getCurrentUser()
  if (!user) return { success: false, error: 'Vous devez être connecté.' }
  const authorizedRoles = [
    'utilisateur-verifie',
    'contributeur',
    'moderateur',
    'pretre',
    'super-admin',
  ]
  const userRole = typeof user.role === 'string' ? user.role : ''
  if (!authorizedRoles.includes(userRole)) {
    return { success: false, error: 'Votre compte doit être vérifié pour vous inscrire.' }
  }

  const payload = await getPayload()
  const evenementIdNum = Number(parsed.data.evenementId)
  if (isNaN(evenementIdNum)) return { success: false, error: 'ID événement invalide.' }

  let evenement: Evenement
  try {
    evenement = await payload.findByID({ collection: 'evenements', id: evenementIdNum })
  } catch {
    return { success: false, error: 'Événement introuvable.' }
  }

  if (!evenement.inscriptionActive)
    return { success: false, error: 'Les inscriptions ne sont pas ouvertes pour cet événement.' }
  if (evenement.statut === 'annule') return { success: false, error: 'Cet événement a été annulé.' }
  if (evenement.dateDebut && new Date(evenement.dateDebut) < new Date())
    return { success: false, error: "L'événement est déjà passé." }

  // Vérification unicité
  const existing = await payload.find({
    collection: 'inscriptions',
    where: {
      and: [
        { evenement: { equals: evenementIdNum } },
        { utilisateur: { equals: user.id } },
        { statut: { equals: 'active' } },
      ],
    },
    limit: 1,
  })
  if (existing.totalDocs > 0)
    return { success: false, error: 'Vous êtes déjà inscrit(e) à cet événement.' }

  // Vérification places
  if (evenement.places) {
    const restantes = await getPlacesRestantes(evenementIdNum, evenement.places)
    if (restantes !== null && restantes < parsed.data.adultes + parsed.data.enfants) {
      return {
        success: false,
        error: `Plus de places disponibles (${String(restantes)} restante${restantes > 1 ? 's' : ''}).`,
      }
    }
  }

  // L'INSERT est protégé en base par le trigger `enforce_inscriptions_capacity`
  // (migration 20260510_120000) qui sérialise les inserts concurrents et
  // refuse les overbookings. Le check applicatif ci-dessus reste utile pour
  // un retour utilisateur immédiat, mais c'est la base qui fait foi.
  try {
    const inscription = await payload.create({
      collection: 'inscriptions',
      data: {
        evenement: evenementIdNum,
        utilisateur: user.id,
        adultes: parsed.data.adultes,
        enfants: parsed.data.enfants,
        statut: 'active',
      },
    })

    const userEmail = typeof user.email === 'string' ? user.email.trim() : ''

    return {
      success: true,
      inscriptionId: inscription.id,
      ...(userEmail ? {} : { emailMissing: true }),
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    if (message.includes('inscriptions_overbooked')) {
      return { success: false, error: 'Plus de places disponibles.' }
    }
    throw err
  }
}
