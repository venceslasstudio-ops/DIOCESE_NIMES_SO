import { createHmac, timingSafeEqual } from 'node:crypto'
import { createElement } from 'react'
import { render } from '@react-email/render'

import DigestWeekEmail from '@/emails/digest-week'
import { getEnv } from '@/lib/env'
import { logger } from '@/lib/logger'
import {
  type DigestBaseItem,
  type DigestHiddenCounts,
  type DigestParishGroup,
  type DigestRecipient,
  type DigestRenderOutput,
  type DigestSectionKey,
  type DigestSnapshot,
} from './digest-types'

export async function renderDigest(
  snapshot: DigestSnapshot,
  recipient: DigestRecipient,
): Promise<DigestRenderOutput> {
  const filtered = filterSnapshotForRecipient(snapshot, recipient.followedParoisseSlugs)
  const token = recipient.unsubscribeToken ?? makeUnsubscribeToken(recipient.id, snapshot.weekISO)
  const absUnsubscribeUrl = absoluteUnsubscribeUrl(recipient, snapshot.weekISO)
  const base = getEnv().SITE_URL ?? getEnv().NEXT_PUBLIC_SITE_URL
  const hydratedRecipient = {
    ...recipient,
    unsubscribeToken: token,
    unsubscribeUrl: absUnsubscribeUrl,
    preferencesUrl: `${base}/parametres/notifications`,
    legalUrl: `${base}/mentions-legales`,
  }
  const withTrackedLinks = addTrackingToSnapshot(filtered)
  const subject = subjectFor(withTrackedLinks, hydratedRecipient)
  const preheader = preheaderFor(withTrackedLinks, hydratedRecipient)
  const element = createElement(DigestWeekEmail, {
    snapshot: withTrackedLinks,
    recipient: hydratedRecipient,
  })
  const html = await render(element)
  const text = textDigest(withTrackedLinks, hydratedRecipient)

  logger.info(
    {
      recipientId: recipient.id,
      htmlBytes: Buffer.byteLength(html, 'utf8'),
      isEmpty: withTrackedLinks.isEmpty,
    },
    'digest.render',
  )

  return { html, text, subject, preheader }
}

export function filterSnapshotForRecipient(
  snapshot: DigestSnapshot,
  followedParoisseSlugs: string[],
): DigestSnapshot {
  const allowed = new Set(followedParoisseSlugs.filter(Boolean))
  const allowAll = allowed.size === 0
  const grouped = <TItem extends DigestBaseItem>(
    groups: DigestParishGroup<TItem>[],
  ): DigestParishGroup<TItem>[] =>
    groups
      .map((group) => ({
        ...group,
        items: group.items.filter(
          (item) => allowAll || !item.paroisseSlug || allowed.has(item.paroisseSlug),
        ),
      }))
      .filter((group) => group.items.length > 0)
  const flat = <TItem extends DigestBaseItem>(items: TItem[]): TItem[] =>
    items.filter((item) => allowAll || !item.paroisseSlug || allowed.has(item.paroisseSlug))

  const sections: DigestSnapshot['sections'] = {
    annoncesNouvelles: grouped(snapshot.sections.annoncesNouvelles),
    evenementsAVenir: grouped(snapshot.sections.evenementsAVenir),
    homeliesPubliees: flat(snapshot.sections.homeliesPubliees),
    missionsOuvertes: flat(snapshot.sections.missionsOuvertes),
    intentionsRecentes: flat(snapshot.sections.intentionsRecentes),
    vieParoisse: flat(snapshot.sections.vieParoisse),
  }
  const totalCount = countSections(sections)
  const hiddenCounts = zeroHiddenCounts()

  return {
    ...snapshot,
    sections,
    totalCount,
    hiddenCounts,
    isEmpty: totalCount === 0,
  }
}

export function makeUnsubscribeToken(userId: number | string, weekISO: string): string {
  const secret = getEnv().DIGEST_UNSUBSCRIBE_SECRET
  return createHmac('sha256', secret)
    .update(`${String(userId)}:${weekISO}`)
    .digest('hex')
    .slice(0, 24)
}

export function verifyUnsubscribeToken(
  token: string,
  userId: number | string,
  weekISO: string,
): boolean {
  const expected = makeUnsubscribeToken(userId, weekISO)
  const left = Buffer.from(token)
  const right = Buffer.from(expected)
  if (left.length !== right.length) return false
  return timingSafeEqual(left, right)
}

export function absoluteUnsubscribeUrl(recipient: DigestRecipient, weekISO: string): string {
  const params = new URLSearchParams({
    token: recipient.unsubscribeToken ?? makeUnsubscribeToken(recipient.id, weekISO),
    userId: String(recipient.id),
    weekISO,
  })
  const base = getEnv().SITE_URL ?? getEnv().NEXT_PUBLIC_SITE_URL
  return new URL(`/api/digest/unsubscribe?${params.toString()}`, base).toString()
}

function addTrackingToSnapshot(snapshot: DigestSnapshot): DigestSnapshot {
  const mapItem =
    (section: DigestSectionKey) =>
    (item: DigestBaseItem): DigestBaseItem => ({
      ...item,
      url: withUtm(item.url, snapshot.weekISO, section, item.id),
    })
  const mapGroup = <TItem extends DigestBaseItem>(
    section: DigestSectionKey,
    groups: DigestParishGroup<TItem>[],
  ) => groups.map((group) => ({ ...group, items: group.items.map(mapItem(section)) as TItem[] }))

  return {
    ...snapshot,
    sections: {
      annoncesNouvelles: mapGroup('annoncesNouvelles', snapshot.sections.annoncesNouvelles),
      evenementsAVenir: mapGroup('evenementsAVenir', snapshot.sections.evenementsAVenir),
      homeliesPubliees: snapshot.sections.homeliesPubliees.map(mapItem('homeliesPubliees')),
      missionsOuvertes: snapshot.sections.missionsOuvertes.map(mapItem('missionsOuvertes')),
      intentionsRecentes: snapshot.sections.intentionsRecentes.map(mapItem('intentionsRecentes')),
      vieParoisse: snapshot.sections.vieParoisse.map(mapItem('vieParoisse')),
    },
  }
}

function withUtm(
  url: string,
  weekISO: string,
  section: DigestSectionKey,
  itemId: number | string,
): string {
  const parsed = new URL(url, getEnv().NEXT_PUBLIC_SITE_URL)
  parsed.searchParams.set('utm_source', 'digest')
  parsed.searchParams.set('utm_medium', 'email')
  parsed.searchParams.set('utm_campaign', weekISO)
  parsed.searchParams.set('utm_content', `${section}-${String(itemId)}`)
  return parsed.toString()
}

function subjectFor(snapshot: DigestSnapshot, recipient: DigestRecipient): string {
  const count = snapshot.totalCount
  const base = recipient.paroissePrincipaleNom
    ? `🕊️ Cette semaine à ${recipient.paroissePrincipaleNom} (${String(count)})`
    : '🕊️ Votre semaine à Nîmes Sud-Ouest'
  return truncateSubject(base, 60)
}

function preheaderFor(snapshot: DigestSnapshot, recipient: DigestRecipient): string {
  const parish = recipient.paroissePrincipaleNom ?? 'Nîmes Sud-Ouest'
  return `Cette semaine à ${parish} — ${String(snapshot.totalCount)} nouveautés`
}

function truncateSubject(value: string, max: number): string {
  if (value.length <= max) return value
  return `${value.slice(0, max - 1).trimEnd()}…`
}

function textDigest(snapshot: DigestSnapshot, recipient: DigestRecipient): string {
  const lines = [
    preheaderFor(snapshot, recipient),
    '',
    `Bonjour ${recipient.firstName},`,
    '',
    'Voici les nouvelles de vos paroisses.',
  ]
  pushFlat(lines, 'Vie de la paroisse', snapshot.sections.vieParoisse)
  pushGrouped(lines, 'Annonces', snapshot.sections.annoncesNouvelles)
  pushGrouped(lines, 'Événements à venir', snapshot.sections.evenementsAVenir)
  pushFlat(lines, 'Homélies', snapshot.sections.homeliesPubliees)
  pushFlat(lines, 'Missions ouvertes', snapshot.sections.missionsOuvertes)
  pushFlat(lines, 'Intentions de prière', snapshot.sections.intentionsRecentes)
  lines.push(
    '',
    `Se désabonner : ${recipient.unsubscribeUrl ?? absoluteUnsubscribeUrl(recipient, snapshot.weekISO)}`,
  )
  lines.push(
    `Préférences notifications : ${getEnv().NEXT_PUBLIC_SITE_URL}/parametres/notifications`,
  )
  lines.push("Adresse postale : Paroisse Nîmes Sud-Ouest, 1 rue de l'Église, 30000 Nîmes")
  return lines.join('\n')
}

function pushGrouped<TItem extends DigestBaseItem>(
  lines: string[],
  title: string,
  groups: DigestParishGroup<TItem>[],
): void {
  if (groups.length === 0) return
  lines.push('', title)
  for (const group of groups) {
    lines.push(group.paroisseNom ?? group.paroisseSlug)
    for (const item of group.items) lines.push(`- ${item.title} — ${item.excerpt} — ${item.url}`)
    if (group.hiddenCount) lines.push(`+ ${String(group.hiddenCount)} autres → voir l'app`)
  }
}

function pushFlat(lines: string[], title: string, items: DigestBaseItem[]): void {
  if (items.length === 0) return
  lines.push('', title)
  for (const item of items) lines.push(`- ${item.title} — ${item.excerpt} — ${item.url}`)
}

function countSections(sections: DigestSnapshot['sections']): number {
  return (
    sections.annoncesNouvelles.reduce((sum, group) => sum + group.items.length, 0) +
    sections.evenementsAVenir.reduce((sum, group) => sum + group.items.length, 0) +
    sections.homeliesPubliees.length +
    sections.missionsOuvertes.length +
    sections.intentionsRecentes.length +
    sections.vieParoisse.length
  )
}

function zeroHiddenCounts(): DigestHiddenCounts {
  return {
    annoncesNouvelles: 0,
    evenementsAVenir: 0,
    homeliesPubliees: 0,
    missionsOuvertes: 0,
    intentionsRecentes: 0,
    vieParoisse: 0,
  }
}
