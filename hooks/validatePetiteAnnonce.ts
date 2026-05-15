import { APIError } from 'payload'
import type { CollectionBeforeChangeHook } from 'payload'

import { checkBadwords } from '../lib/moderation/badword-filter'
import { logger } from '../lib/logger'

interface MinimalKV {
  get(key: string): Promise<string | null>
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>
}

async function getKV(): Promise<MinimalKV | null> {
  try {
    const mod = await import('@cloudflare/next-on-pages')
    const ctx = mod.getRequestContext() as { env?: { RATE_LIMIT_KV?: MinimalKV } }
    return ctx.env?.RATE_LIMIT_KV ?? null
  } catch {
    return null
  }
}

export const validatePetiteAnnonce: CollectionBeforeChangeHook = async ({
  data,
  req,
  operation,
}) => {
  if (operation !== 'create') return data

  if (!req.user) {
    throw new APIError('Authentification requise pour publier une petite annonce.', 401)
  }

  // Assign auteur
  if (!data.auteur) {
    data = { ...data, auteur: req.user.id }
  }

  // Validation dateExpiration ≤ 30 jours
  const dateExpiration = data.dateExpiration ? new Date(data.dateExpiration as string) : null
  if (!dateExpiration || isNaN(dateExpiration.getTime())) {
    throw new APIError("La date d'expiration est requise et doit être une date valide.", 400)
  }

  const now = new Date()
  if (dateExpiration <= now) {
    throw new APIError("La date d'expiration doit être dans le futur.", 400)
  }

  const dateMax = new Date()
  dateMax.setDate(dateMax.getDate() + 30)
  if (dateExpiration > dateMax) {
    throw new APIError("La date d'expiration ne peut pas dépasser 30 jours.", 400)
  }

  // Quota max 3 annonces publiées simultanées
  const existingPubliees = await req.payload.find({
    collection: 'petites-annonces',
    where: {
      and: [{ auteur: { equals: req.user.id } }, { statut: { equals: 'publiee' } }],
    },
    limit: 0,
    depth: 0,
    overrideAccess: true,
  })
  if (existingPubliees.totalDocs >= 3) {
    throw new APIError(
      "Vous avez déjà 3 annonces publiées. Retirez-en une avant d'en créer une nouvelle.",
      400,
    )
  }

  // Filtre badwords
  const global = await req.payload.findGlobal({ slug: 'bad-word-list' })
  const badwordsList = ((global.mots ?? []) as { mot?: string }[])
    .map((item) => item.mot)
    .filter((m): m is string => Boolean(m))

  const titre = data.titre as string
  const description = data.description as string
  const textToCheck = `${titre} ${description}`

  let hasBadword = false
  let matches: string[] = []

  if (badwordsList.length > 0 && textToCheck.trim().length > 0) {
    try {
      const result = checkBadwords(textToCheck, badwordsList)
      hasBadword = result.hasBadword
      matches = result.matches
    } catch {
      hasBadword = true
      matches = ['[Texte trop long - vérification manuelle requise]']
    }
  }

  // Vérifier si l'utilisateur est trusted via KV flag pa_trusted:<userId>
  const kv = await getKV()
  const trustedKey = `pa_trusted:${String(req.user.id)}`
  let isTrusted = false
  try {
    const trustedValue = kv ? await kv.get(trustedKey) : null
    isTrusted = trustedValue === '1'
  } catch {
    isTrusted = false
  }

  if (hasBadword || !isTrusted) {
    data.statut = 'en_attente'
    data.premiereAnnonce = !isTrusted
    if (hasBadword) {
      data.badwordDetected = true
    }
  } else {
    data.statut = 'publiee'
    data.datePublication = new Date().toISOString()
  }

  // Marquer comme trusted si l'annonce est publiée
  if (data.statut === 'publiee' && kv) {
    try {
      await kv.put(trustedKey, '1', { expirationTtl: 365 * 24 * 3600 })
    } catch {
      // Ignorer l'erreur KV en silence
    }
  }

  if (hasBadword) {
    logger.warn(
      {
        type: 'petite-annonce',
        targetId: data.id ?? 'new',
        matchCount: matches.length,
        userId: String(req.user.id),
        field: matches.some((m) => titre.toLowerCase().includes(m.toLowerCase()))
          ? 'titre'
          : 'description',
      },
      'Contenu auto-flaggé (petite annonce)',
    )
  }

  return data
}
