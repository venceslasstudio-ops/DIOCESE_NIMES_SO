// @ts-nocheck
import type { Payload } from 'payload'
import { RRule } from 'rrule'
import type { Evenement, AelfCache } from '@/payload-types'
import { AelfResponseSchema, type AelfResponse } from '@/lib/aelf/types'
import { getCurrentLiturgicalSeason } from '@/lib/utils/liturgical-calendar'

/* ─── Types helpers ─────────────────────────────────────────────── */

export interface HoraireEntry {
  jour: string
  heure: string
  lieu?: string
}

export interface AnnonceFeuille {
  titre: string
  extrait: string
}

export interface EvenementFeuille {
  date: string
  titre: string
  heure: string
  lieu: string
}

export interface VieParoisseFeuille {
  type: string
  nom: string
  date: string
}

export interface IntentionFeuille {
  texte: string
  auteur: string
}

export interface LectureRef {
  type: string
  reference: string
  texteCourt?: string
}

export interface LiturgicalInfo {
  nomDimanche: string
  couleur: string
  tempsLiturgique: string
}

/* ─── Paroisse ──────────────────────────────────────────────────── */

export async function loadParoisse(
  payload: Payload,
  paroisseSlug: string,
): Promise<Paroisse | null> {
  const result = await payload.find({
    collection: 'paroisses',
    where: { slug: { equals: paroisseSlug } },
    limit: 1,
  })
  return (
    (result.docs[0] as
      | {
          id: number
          slug: string
          nom: string
          photoCouvUrl?: string | null
          horairesHiver?: unknown
          horairesEte?: unknown
          horairesActifs?: string | null
        }
      | undefined) ?? null
  )
}

/* ─── Horaires ──────────────────────────────────────────────────── */

export function resolveHoraires(paroisse: Paroisse, _weekStart: Date): HoraireEntry[] {
  const isSummer = paroisse.horairesActifs === 'ete'
  const raw = isSummer ? paroisse.horairesEte : paroisse.horairesHiver

  if (!raw || typeof raw !== 'object') return []

  const data = raw as Record<string, unknown>
  const entries: HoraireEntry[] = []

  const semaine = data.semaine
  if (Array.isArray(semaine)) {
    for (const item of semaine) {
      if (item && typeof item === 'object') {
        const i = item as Record<string, unknown>
        if (typeof i.jour === 'string' && typeof i.heure === 'string') {
          entries.push({
            jour: i.jour,
            heure: i.heure,
            lieu: typeof i.lieu === 'string' ? i.lieu : undefined,
          })
        }
      }
    }
  }

  // Ajouter samedi / dimanche s'ils existent
  const joursSpeciaux = ['samedi', 'dimanche']
  for (const key of joursSpeciaux) {
    const val = data[key]
    if (typeof val === 'string') {
      entries.push({ jour: key, heure: val })
    }
  }

  // Ordonner lundi -> dimanche
  const jourOrdre = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche']
  return entries.sort(
    (a, b) => jourOrdre.indexOf(a.jour.toLowerCase()) - jourOrdre.indexOf(b.jour.toLowerCase()),
  )
}

export function loadHorairesForWeek(paroisse: Paroisse, _weekStart: Date): HoraireEntry[] {
  return resolveHoraires(paroisse, _weekStart)
}

/* ─── Confessions / Adoration / Chapelet ────────────────────────── */

export function loadDevotions(paroisse: Paroisse): {
  confession?: string
  adoration?: string
  chapelet?: string
} {
  return {
    confession: paroisse.confession ?? undefined,
    adoration: paroisse.adoration ?? undefined,
    chapelet: paroisse.chapelet ?? undefined,
  }
}

/* ─── Annonces ──────────────────────────────────────────────────── */

export async function loadAnnoncesForWeek(
  payload: Payload,
  paroisseId: number,
  weekStart: Date,
  weekEnd: Date,
  max = 10,
): Promise<AnnonceFeuille[]> {
  const result = await payload.find({
    collection: 'annonces',
    where: {
      and: [
        { paroisse: { equals: paroisseId } },
        { statut: { equals: 'published' } },
        { publishedAt: { less_than_equal: weekEnd.toISOString() } },
        {
          or: [
            { dateExpiration: { greater_than_equal: weekStart.toISOString() } },
            { dateExpiration: { equals: null } },
          ],
        },
      ],
    },
    limit: max + 1,
    sort: '-publishedAt',
  })

  const docs = result.docs

  return docs.map((a) => ({
    titre: a.titre,
    extrait: a.extrait ?? '',
  }))
}

/* ─── Événements ────────────────────────────────────────────────── */

function resolveOccurrences(
  ev: Evenement,
  weekStart: Date,
  weekEnd: Date,
): { dateDebut: Date; dateFin?: Date }[] {
  const occurrences: { dateDebut: Date; dateFin?: Date }[] = []

  if (!ev.rrule) {
    const start = new Date(ev.dateDebut)
    if (start >= weekStart && start <= weekEnd) {
      occurrences.push({
        dateDebut: start,
        dateFin: ev.dateFin ? new Date(ev.dateFin) : undefined,
      })
    }
    return occurrences
  }

  try {
    const rrule = RRule.fromString(
      `DTSTART:${new Date(ev.dateDebut).toISOString().replace(/[-:]/g, '').split('.')[0] ?? ''}Z\nRRULE:${ev.rrule}`,
    )
    const between = rrule.between(weekStart, weekEnd, true)
    for (const d of between) {
      occurrences.push({ dateDebut: d, dateFin: ev.dateFin ? new Date(ev.dateFin) : undefined })
    }
  } catch {
    // Fallback: essayer juste la date de début
    const start = new Date(ev.dateDebut)
    if (start >= weekStart && start <= weekEnd) {
      occurrences.push({ dateDebut: start, dateFin: ev.dateFin ? new Date(ev.dateFin) : undefined })
    }
  }

  return occurrences
}

export async function loadEvenementsForWeek(
  payload: Payload,
  paroisseId: number,
  weekStart: Date,
  weekEnd: Date,
  max = 12,
): Promise<EvenementFeuille[]> {
  const result = await payload.find({
    collection: 'evenements',
    where: {
      and: [{ paroisses: { contains: paroisseId } }, { statut: { equals: 'published' } }],
    },
    limit: 100,
    sort: 'dateDebut',
  })

  const docs = result.docs
  const items: EvenementFeuille[] = []

  for (const ev of docs) {
    const occurrences = resolveOccurrences(ev, weekStart, weekEnd)
    for (const occ of occurrences) {
      if (items.length >= max) break
      const fmt = new Intl.DateTimeFormat('fr-FR', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        timeZone: 'Europe/Paris',
      })
      const heureFmt = new Intl.DateTimeFormat('fr-FR', {
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'Europe/Paris',
      })

      items.push({
        date: fmt.format(occ.dateDebut),
        titre: ev.titre,
        heure: heureFmt.format(occ.dateDebut).replace(':', 'h'),
        lieu: ev.lieu ?? '',
      })
    }
    if (items.length >= max) break
  }

  return items.slice(0, max)
}

/* ─── Vie Paroisse ──────────────────────────────────────────────── */

export async function loadVieParoisseForWeek(
  payload: Payload,
  paroisseId: number,
  weekStart: Date,
  _weekEnd: Date,
): Promise<VieParoisseFeuille[]> {
  // On prend la semaine ÉCOULÉE (7 jours avant weekStart)
  const prevWeekStart = new Date(weekStart)
  prevWeekStart.setDate(prevWeekStart.getDate() - 7)
  const prevWeekEnd = new Date(weekStart)
  prevWeekEnd.setDate(prevWeekEnd.getDate() - 1)

  const result = await payload.find({
    collection: 'vie-paroisse',
    where: {
      and: [
        { paroisse: { equals: paroisseId } },
        { statut: { equals: 'published' } },
        { consentementPublication: { equals: true } },
        { dateEvenement: { greater_than_equal: prevWeekStart.toISOString() } },
        { dateEvenement: { less_than_equal: prevWeekEnd.toISOString() } },
      ],
    },
    limit: 20,
    sort: 'dateEvenement',
  })

  const docs = result.docs

  return docs.map((v) => {
    const typeLabels: Record<string, string> = {
      deces: 'Décès',
      mariage: 'Mariage',
      bapteme: 'Baptême',
    }
    const nom = v.nomSecondaire ? `${v.nomPrincipal} & ${v.nomSecondaire}` : v.nomPrincipal
    return {
      type: typeLabels[v.type] ?? v.type,
      nom,
      date: new Intl.DateTimeFormat('fr-FR', {
        day: 'numeric',
        month: 'long',
        timeZone: 'Europe/Paris',
      }).format(new Date(v.dateEvenement)),
    }
  })
}

/* ─── Intentions de prière ──────────────────────────────────────── */

export async function loadTopIntentionsPriere(
  payload: Payload,
  limit = 5,
): Promise<IntentionFeuille[]> {
  const result = await payload.find({
    collection: 'intentions-priere',
    where: {
      and: [{ statut: { equals: 'approved' } }],
    },
    limit,
    sort: '-createdAt',
  })

  const docs = result.docs

  return docs.map((i) => ({
    texte: i.texte,
    auteur: i.anonyme || !i.prenom ? 'Anonyme' : i.prenom,
  }))
}

/* ─── Lectures du dimanche ──────────────────────────────────────── */

export async function loadLecturesDimanche(
  payload: Payload,
  weekStart: Date,
): Promise<{ references: LectureRef[]; evangileExtrait?: string } | null> {
  // Calculer le dimanche de la semaine (weekStart = lundi, dimanche = +6)
  const dimanche = new Date(weekStart)
  dimanche.setDate(dimanche.getDate() + 6)
  const dateStr = dimanche.toISOString().split('T')[0]

  // 1. Essayer le cache AELF
  try {
    const cacheResult = await payload.find({
      collection: 'aelf-cache',
      where: { date: { equals: dateStr } },
      limit: 1,
    })
    const cacheEntry = cacheResult.docs[0]
    if (cacheEntry?.donnees && typeof cacheEntry.donnees === 'object') {
      const parsed = AelfResponseSchema.safeParse(cacheEntry.donnees)
      if (parsed.success) {
        return extractLectures(parsed.data)
      }
    }
  } catch {
    // Cache indisponible
  }

  return null
}

function extractLectures(data: AelfResponse): {
  references: LectureRef[]
  evangileExtrait?: string
} {
  const references: LectureRef[] = []
  let evangileExtrait: string | undefined

  for (const messe of data.messes) {
    for (const lecture of messe.lectures) {
      const typeMap: Record<string, string> = {
        lecture1: '1ʳᵉ lecture',
        psaume: 'Psaume',
        lecture2: '2ᵉ lecture',
        evangile: 'Évangile',
      }

      const typeLabel = typeMap[lecture.type] ?? lecture.type
      const ref = lecture.ref || lecture.titre || ''

      references.push({
        type: typeLabel,
        reference: ref,
        texteCourt:
          lecture.type === 'evangile' ? (lecture.verset_evangile ?? undefined) : undefined,
      })

      if (lecture.type === 'evangile' && lecture.verset_evangile) {
        evangileExtrait = lecture.verset_evangile
      }
    }
  }

  return { references, evangileExtrait }
}

/* ─── Info liturgique ───────────────────────────────────────────── */

export function loadLiturgicalInfo(weekStart: Date): LiturgicalInfo {
  const dimanche = new Date(weekStart)
  dimanche.setDate(dimanche.getDate() + 6)

  const season = getCurrentLiturgicalSeason(dimanche)

  // Couleurs liturgiques en texte
  const couleurMap: Record<string, string> = {
    avent: 'Violette',
    noel: 'Blanche',
    careme: 'Violette',
    paques: 'Blanche',
    ordinaire: 'Verte',
  }

  return {
    nomDimanche: season.name,
    couleur: couleurMap[season.season] ?? 'Verte',
    tempsLiturgique: season.name,
  }
}
