import sanitizeHtml from 'sanitize-html'

import { getEnv } from '@/lib/env'
import { logger } from '@/lib/logger'
import {
  DIGEST_LIMITS,
  type AnnonceDigestItem,
  type DigestBaseItem,
  type DigestHiddenCounts,
  type DigestParishGroup,
  type DigestSectionKey,
  type DigestSnapshot,
  type EvenementDigestItem,
  type HomelieDigestItem,
  type IntentionDigestItem,
  type MissionDigestItem,
  type VieParoisseDigestItem,
} from './digest-types'

export interface DigestPayload {
  find(args: Record<string, unknown>): Promise<{ docs: unknown[]; totalDocs?: number }>
}

interface WeekRange {
  weekISO: string
  start: Date
  end: Date
  futureStart: Date
  futureEnd: Date
  weekLabel: string
}

interface RelationInfo {
  id?: number | string
  slug?: string
  nom?: string
  couleur?: string
}

const FALLBACK_PARISH = {
  slug: 'nimes-sud-ouest',
  nom: 'Nîmes Sud-Ouest',
}

export async function composeDigest(
  payload: DigestPayload,
  weekISO: string,
): Promise<DigestSnapshot> {
  const range = buildWeekRange(weekISO)

  try {
    const [annonces, evenements, homelies, missions, intentions, vieParoisse] = await Promise.all([
      findDocs(payload, 'annonces', {
        where: {
          and: [
            { statut: { equals: 'published' } },
            { publishedAt: { greater_than_equal: range.start.toISOString() } },
            { publishedAt: { less_than_equal: range.end.toISOString() } },
          ],
        },
        sort: '-publishedAt',
        limit: DIGEST_LIMITS.annoncesNouvelles + 25,
        depth: 1,
      }),
      findDocs(payload, 'evenements', {
        where: {
          and: [
            { statut: { equals: 'published' } },
            { dateDebut: { greater_than_equal: range.futureStart.toISOString() } },
            { dateDebut: { less_than_equal: range.futureEnd.toISOString() } },
          ],
        },
        sort: 'dateDebut',
        limit: DIGEST_LIMITS.evenementsAVenir + 25,
        depth: 1,
      }),
      findDocs(payload, 'homelies', {
        where: {
          and: [
            { date: { greater_than_equal: range.start.toISOString() } },
            { date: { less_than_equal: range.end.toISOString() } },
          ],
        },
        sort: '-date',
        limit: DIGEST_LIMITS.homeliesPubliees + 25,
        depth: 1,
      }),
      findDocs(payload, 'missions', {
        where: { statut: { equals: 'ouverte' } },
        sort: '-updatedAt',
        limit: DIGEST_LIMITS.missionsOuvertes + 25,
        depth: 1,
      }),
      findDocs(payload, 'intentions-priere', {
        where: {
          and: [
            { statut: { equals: 'approved' } },
            { createdAt: { greater_than_equal: range.start.toISOString() } },
            { createdAt: { less_than_equal: range.end.toISOString() } },
          ],
        },
        sort: '-createdAt',
        limit: DIGEST_LIMITS.intentionsRecentes + 25,
        depth: 1,
      }),
      findDocs(payload, 'vie-paroisse', {
        where: {
          and: [
            { statut: { equals: 'published' } },
            { consentementPublication: { equals: true } },
            { dateEvenement: { greater_than_equal: range.start.toISOString() } },
            { dateEvenement: { less_than_equal: range.end.toISOString() } },
          ],
        },
        sort: '-dateEvenement',
        limit: DIGEST_LIMITS.vieParoisse + 25,
        depth: 1,
      }),
    ])

    const annoncesItems = limitItems(
      annonces.map(mapAnnonce).filter(isDigestItem),
      'annoncesNouvelles',
      'desc',
    )
    const evenementsItems = limitItems(
      evenements.map(mapEvenement).filter(isDigestItem),
      'evenementsAVenir',
      'asc',
    )
    const homeliesItems = limitItems(
      homelies.map(mapHomelie).filter(isDigestItem),
      'homeliesPubliees',
      'desc',
    )
    const missionsItems = limitItems(
      missions.map(mapMission).filter(isDigestItem),
      'missionsOuvertes',
      'desc',
    )
    const intentionsItems = limitItems(
      intentions.map(mapIntention).filter(isDigestItem),
      'intentionsRecentes',
      'desc',
    )
    const vieParoisseItems = limitItems(
      vieParoisse.map(mapVieParoisse).filter(isDigestItem),
      'vieParoisse',
      'desc',
    )

    const hiddenCounts: DigestHiddenCounts = {
      annoncesNouvelles: annoncesItems.hiddenCount,
      evenementsAVenir: evenementsItems.hiddenCount,
      homeliesPubliees: homeliesItems.hiddenCount,
      missionsOuvertes: missionsItems.hiddenCount,
      intentionsRecentes: intentionsItems.hiddenCount,
      vieParoisse: vieParoisseItems.hiddenCount,
    }

    const sections = {
      annoncesNouvelles: groupByParish(annoncesItems.items),
      evenementsAVenir: groupByParish(evenementsItems.items),
      homeliesPubliees: homeliesItems.items,
      missionsOuvertes: missionsItems.items,
      intentionsRecentes: intentionsItems.items,
      vieParoisse: vieParoisseItems.items,
    }

    const totalCount = countSections(sections)
    const snapshot: DigestSnapshot = {
      weekISO: range.weekISO,
      weekLabel: range.weekLabel,
      isEmpty: totalCount === 0,
      totalCount,
      hiddenCounts,
      sections,
    }

    if (snapshot.isEmpty) {
      logger.warn({ weekISO, op: 'digest.empty_snapshot' }, 'digest.empty_snapshot')
    } else {
      logger.info(
        { weekISO, totalItems: totalCount, byCategoryCounts: sectionCounts(sections) },
        'digest.compose',
      )
    }

    return snapshot
  } catch (err) {
    logger.error({ err, weekISO, op: 'digest.compose.error' }, 'digest.compose.error')
    throw err
  }
}

export function currentWeekISO(date = new Date()): string {
  const utc = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()))
  const day = utc.getUTCDay() || 7
  utc.setUTCDate(utc.getUTCDate() + 4 - day)
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1))
  const week = Math.ceil(((utc.getTime() - yearStart.getTime()) / 86400000 + 1) / 7)
  return `${String(utc.getUTCFullYear())}-W${String(week).padStart(2, '0')}`
}

export function buildWeekRange(weekISO: string): WeekRange {
  const match = /^(\d{4})-W(\d{2})$/.exec(weekISO)
  if (!match) throw new Error(`weekISO invalide : ${weekISO}`)

  const year = Number(match[1])
  const week = Number(match[2])
  if (week < 1 || week > 53) throw new Error(`weekISO invalide : ${weekISO}`)

  const jan4 = new Date(Date.UTC(year, 0, 4))
  const jan4Day = jan4.getUTCDay() || 7
  const week1Monday = new Date(jan4)
  week1Monday.setUTCDate(jan4.getUTCDate() - jan4Day + 1)

  const start = new Date(week1Monday)
  start.setUTCDate(week1Monday.getUTCDate() + (week - 1) * 7)
  start.setUTCHours(0, 0, 0, 0)

  const end = new Date(start)
  end.setUTCDate(start.getUTCDate() + 6)
  end.setUTCHours(23, 59, 59, 999)

  const futureStart = new Date(start)
  futureStart.setUTCDate(start.getUTCDate() + 1)

  const futureEnd = new Date(start)
  futureEnd.setUTCDate(start.getUTCDate() + 7)
  futureEnd.setUTCHours(23, 59, 59, 999)

  return { weekISO, start, end, futureStart, futureEnd, weekLabel: formatWeekLabel(start, end) }
}

async function findDocs(
  payload: DigestPayload,
  collection: string,
  args: Record<string, unknown>,
): Promise<unknown[]> {
  const result = await payload.find({ collection, ...args })
  return Array.isArray(result.docs) ? result.docs : []
}

function mapAnnonce(doc: unknown): AnnonceDigestItem | null {
  const d = asRecord(doc)
  const parish = relationInfo(d.paroisse)
  return baseItem(d, {
    title: stringField(d.titre),
    excerpt: textFrom(d.extrait ?? d.contenu),
    url: absoluteUrl(`/annonces/${stringField(d.slug)}`),
    date: stringField(d.publishedAt ?? d.createdAt),
    imageUrl: imageUrl(d.photo),
    parish,
  })
}

function mapEvenement(doc: unknown): EvenementDigestItem | null {
  const d = asRecord(doc)
  const parish = firstRelationInfo(d.paroisses)
  const item = baseItem(d, {
    title: stringField(d.titre),
    excerpt: textFrom(d.lieu ?? d.description),
    url: absoluteUrl(`/communaute/calendrier/${stringField(d.slug)}`),
    date: stringField(d.dateDebut),
    imageUrl: imageUrl(d.image),
    parish,
  })
  return item ? { ...item, location: stringField(d.lieu) } : null
}

function mapHomelie(doc: unknown): HomelieDigestItem | null {
  const d = asRecord(doc)
  const parish = relationInfo(d.paroisse)
  const item = baseItem(d, {
    title: stringField(d.titre),
    excerpt: textFrom(d.transcript ?? d.pretre),
    url: absoluteUrl(`/prier/homelies/${stringField(d.slug)}`),
    date: stringField(d.date ?? d.createdAt),
    parish,
  })
  return item ? { ...item, pretre: stringField(d.pretre) } : null
}

function mapMission(doc: unknown): MissionDigestItem | null {
  const d = asRecord(doc)
  const parish = relationInfo(d.paroisse)
  const item = baseItem(d, {
    title: stringField(d.titre),
    excerpt: textFrom(d.description ?? d.categoriemission),
    url: absoluteUrl(`/communaute/benevolat/${stringField(d.slug)}`),
    date: stringField(d.updatedAt ?? d.createdAt),
    parish,
  })
  return item ? { ...item, urgency: stringField(d.urgence) } : null
}

function mapIntention(doc: unknown): IntentionDigestItem | null {
  const d = asRecord(doc)
  const item = baseItem(d, {
    title: 'Intention de prière',
    excerpt: textFrom(d.texte),
    url: absoluteUrl('/prier/intentions'),
    date: stringField(d.createdAt),
    parish: undefined,
  })
  return item
    ? { ...item, authorLabel: d.anonyme === false ? stringField(d.prenom) : 'Anonyme' }
    : null
}

function mapVieParoisse(doc: unknown): VieParoisseDigestItem | null {
  const d = asRecord(doc)
  const parish = relationInfo(d.paroisse)
  const type = stringField(d.type)
  const title = [type ? labelVieParoisse(type) : 'Vie de la paroisse', stringField(d.nomPrincipal)]
    .filter(Boolean)
    .join(' — ')
  const item = baseItem(d, {
    title,
    excerpt: textFrom(d.description ?? d.nomSecondaire ?? d.nomPrincipal),
    url: absoluteUrl(`/vie-paroisse#${stringField(d.slug) || idString(d.id)}`),
    date: stringField(d.dateEvenement ?? d.createdAt),
    imageUrl: imageUrl(d.photo),
    parish,
  })
  return item ? { ...item, type } : null
}

function baseItem(
  doc: Record<string, unknown>,
  input: {
    title: string
    excerpt: string
    url: string
    date: string
    imageUrl?: string
    parish?: RelationInfo
  },
): DigestBaseItem | null {
  if (!doc.id || !input.title || !input.url) return null
  const id = idString(doc.id)
  if (!id) return null
  return {
    id,
    title: truncateText(input.title, 120),
    excerpt: truncateText(input.excerpt || input.title, 80),
    url: input.url,
    date: input.date || undefined,
    imageUrl: input.imageUrl,
    paroisseSlug: input.parish?.slug,
    paroisseNom: input.parish?.nom,
  }
}

function limitItems<TItem extends DigestBaseItem>(
  items: TItem[],
  section: DigestSectionKey,
  direction: 'asc' | 'desc',
): { items: TItem[]; hiddenCount: number } {
  const sorted = [...items].sort((a, b) => {
    const left = a.date ? Date.parse(a.date) : 0
    const right = b.date ? Date.parse(b.date) : 0
    return direction === 'asc' ? left - right : right - left
  })
  const limit = DIGEST_LIMITS[section]
  return { items: sorted.slice(0, limit), hiddenCount: Math.max(0, sorted.length - limit) }
}

function groupByParish<TItem extends DigestBaseItem>(items: TItem[]): DigestParishGroup<TItem>[] {
  const groups = new Map<string, DigestParishGroup<TItem>>()
  for (const item of items) {
    const slug = item.paroisseSlug ?? FALLBACK_PARISH.slug
    const existing = groups.get(slug)
    if (existing) {
      existing.items.push(item)
    } else {
      groups.set(slug, {
        paroisseSlug: slug,
        paroisseNom: item.paroisseNom ?? FALLBACK_PARISH.nom,
        items: [item],
      })
    }
  }
  return [...groups.values()]
}

function countSections(sections: DigestSnapshot['sections']): number {
  return Object.values(sectionCounts(sections)).reduce((sum, count) => sum + count, 0)
}

function sectionCounts(sections: DigestSnapshot['sections']): Record<DigestSectionKey, number> {
  return {
    annoncesNouvelles: sections.annoncesNouvelles.reduce(
      (sum, group) => sum + group.items.length,
      0,
    ),
    evenementsAVenir: sections.evenementsAVenir.reduce((sum, group) => sum + group.items.length, 0),
    homeliesPubliees: sections.homeliesPubliees.length,
    missionsOuvertes: sections.missionsOuvertes.length,
    intentionsRecentes: sections.intentionsRecentes.length,
    vieParoisse: sections.vieParoisse.length,
  }
}

function formatWeekLabel(start: Date, end: Date): string {
  const startMonth = start.toLocaleDateString('fr-FR', { month: 'long', timeZone: 'UTC' })
  const endMonth = end.toLocaleDateString('fr-FR', { month: 'long', timeZone: 'UTC' })
  const startYear = start.getUTCFullYear()
  const endYear = end.getUTCFullYear()
  const startDay = start.getUTCDate()
  const endDay = end.getUTCDate()
  if (startMonth === endMonth && startYear === endYear) {
    return `Semaine du ${String(startDay)} au ${String(endDay)} ${endMonth} ${String(endYear)}`
  }
  const startLabel = start.toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  })
  const endLabel = end.toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  })
  return `Semaine du ${startLabel} au ${endLabel}`
}

function absoluteUrl(path: string): string {
  const base = getEnv().SITE_URL ?? getEnv().NEXT_PUBLIC_SITE_URL
  if (/^https?:\/\//.test(path)) return path
  return new URL(path, base).toString()
}

function idString(value: unknown): string {
  if (typeof value === 'string') return value
  if (typeof value === 'number') return String(value)
  return ''
}

function textFrom(value: unknown): string {
  if (typeof value === 'string') return sanitizeText(value)
  if (Array.isArray(value)) return value.map(textFrom).filter(Boolean).join(' ')
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>
    const direct = typeof record.text === 'string' ? record.text : ''
    const children = Array.isArray(record.children) ? record.children.map(textFrom).join(' ') : ''
    const root = Array.isArray(record.root) ? record.root.map(textFrom).join(' ') : ''
    return sanitizeText([direct, children, root].filter(Boolean).join(' '))
  }
  return ''
}

function sanitizeText(value: string): string {
  return sanitizeHtml(value, { allowedTags: [], allowedAttributes: {} }).replace(/\s+/g, ' ').trim()
}

function truncateText(value: string, max: number): string {
  const normalized = sanitizeText(value)
  if (normalized.length <= max) return normalized
  return `${normalized.slice(0, Math.max(0, max - 1)).trimEnd()}…`
}

function relationInfo(value: unknown): RelationInfo | undefined {
  const record = asRecordOrNull(value)
  if (!record) return undefined
  return {
    id: typeof record.id === 'number' || typeof record.id === 'string' ? record.id : undefined,
    slug: stringField(record.slug),
    nom: stringField(record.nomCourt ?? record.nom),
    couleur: stringField(record.couleur),
  }
}

function firstRelationInfo(value: unknown): RelationInfo | undefined {
  if (Array.isArray(value)) return relationInfo(value[0])
  return relationInfo(value)
}

function imageUrl(value: unknown): string | undefined {
  const record = asRecordOrNull(value)
  if (!record) return undefined
  const raw = stringField(record.url ?? record.photoCouvUrl)
  if (!raw) return undefined
  return absoluteUrl(raw)
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : {}
}

function asRecordOrNull(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : null
}

function stringField(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

function isDigestItem<TItem extends DigestBaseItem>(value: TItem | null): value is TItem {
  return value !== null
}

function labelVieParoisse(type: string): string {
  if (type === 'deces') return 'Décès'
  if (type === 'mariage') return 'Mariage'
  if (type === 'bapteme') return 'Baptême'
  return 'Vie de la paroisse'
}
