import { z } from 'zod'

import { logger } from '@/lib/logger'
import type { DigestRecipient } from './digest-types'

export interface DigestRecipientsPayload {
  find(args: Record<string, unknown>): Promise<{ docs: unknown[]; totalDocs?: number }>
}

const EMAIL_SCHEMA = z.email()
const MAX_DIGEST_RECIPIENTS = 2000

export async function getDigestRecipients(
  payload: DigestRecipientsPayload,
): Promise<DigestRecipient[]> {
  const result = await payload.find({
    collection: 'utilisateurs',
    where: {
      and: [{ emailDigestOptIn: { equals: true } }, { archived: { not_equals: true } }],
    },
    limit: MAX_DIGEST_RECIPIENTS + 100,
    depth: 1,
    select: {
      email: true,
      nom: true,
      archived: true,
      emailDigestOptIn: true,
      notifPrefs: true,
      paroisse: true,
      paroissesContrib: true,
    },
  })

  const recipients = result.docs
    .map((doc) => digestRecipientFromUser(doc, { requireOptIn: true }))
    .filter((recipient): recipient is DigestRecipient => recipient !== null)

  if (recipients.length > MAX_DIGEST_RECIPIENTS) {
    logger.error(
      {
        op: 'digest.recipients.limit_exceeded',
        recipientsCount: recipients.length,
        max: MAX_DIGEST_RECIPIENTS,
      },
      'digest.recipients.limit_exceeded',
    )
  }

  return recipients.slice(0, MAX_DIGEST_RECIPIENTS)
}

export function digestRecipientFromUser(
  user: unknown,
  options: { requireOptIn?: boolean } = {},
): DigestRecipient | null {
  const doc = asRecord(user)
  const id = typeof doc.id === 'number' ? doc.id : typeof doc.id === 'string' ? Number(doc.id) : NaN
  const email = typeof doc.email === 'string' ? doc.email : ''
  if (!Number.isFinite(id)) return null
  if (!EMAIL_SCHEMA.safeParse(email).success) return null
  if (doc.archived === true) return null
  if (options.requireOptIn !== false && doc.emailDigestOptIn !== true) return null

  const prefs = asRecord(doc.notifPrefs)
  const digestEmail = asRecord(prefs.digestEmail)
  if (options.requireOptIn !== false && digestEmail.enabled !== true) return null

  const mainParish = relationInfo(doc.paroisse)
  const contrib = Array.isArray(doc.paroissesContrib)
    ? doc.paroissesContrib.map(relationInfo).filter(Boolean)
    : []
  const enabledByParish = Object.entries(asRecord(prefs.byParoisse))
    .filter(([, value]) => asRecord(value).enabled === true)
    .map(([slug]) => slug)

  const followedParoisseSlugs = uniqueStrings([
    mainParish?.slug,
    ...contrib.map((p) => p?.slug),
    ...enabledByParish,
  ])

  return {
    id,
    email,
    firstName: firstNameFrom(doc.nom, email),
    paroissePrincipaleSlug: mainParish?.slug,
    paroissePrincipaleNom: mainParish?.nom,
    paroissePrincipaleCouleur: mainParish?.couleur,
    followedParoisseSlugs,
  }
}

function firstNameFrom(name: unknown, email: string): string {
  if (typeof name === 'string' && name.trim()) {
    return name.trim().split(/\s+/)[0] ?? name.trim()
  }
  const localPart = email.split('@')[0] ?? ''
  return localPart.length > 0 ? localPart : 'Bonjour'
}

function relationInfo(
  value: unknown,
): { slug?: string; nom?: string; couleur?: string } | undefined {
  const record = asRecordOrNull(value)
  if (!record) return undefined
  return {
    slug: typeof record.slug === 'string' ? record.slug : undefined,
    nom:
      typeof record.nomCourt === 'string'
        ? record.nomCourt
        : typeof record.nom === 'string'
          ? record.nom
          : undefined,
    couleur: typeof record.couleur === 'string' ? record.couleur : undefined,
  }
}

function uniqueStrings(values: (string | undefined)[]): string[] {
  return [
    ...new Set(
      values.filter((value): value is string => typeof value === 'string' && value.length > 0),
    ),
  ]
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : {}
}

function asRecordOrNull(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : null
}
