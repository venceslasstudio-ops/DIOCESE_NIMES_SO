import { unstable_cache } from 'next/cache'
import type { Paroisse, Evenement } from '../../payload-types'
import { getPayload } from '../payload/getPayloadHMR'
import { logger } from '../logger'
import {
  getFeastForDate,
  isVigilePascale,
  isPremierVendredi,
  isNuitDeNoel,
} from '../liturgique/get-feast-for-date'
import { expandWeeklySchedule } from './expand-weekly-schedule'
import { getParisOffsetMinutes } from './paris-time'
import { HorairesSchema } from '../validation/horaires'
import type { NextMassInfo, CouleurLiturgique } from './types'

export interface GetNextMassOptions {
  paroisseSlug: string
  now?: Date
}

/** Durée typique d'une messe en minutes (pour déterminer `finished`). */
const MASSE_DUREE_MIN = 75

/** Fenêtre "imminente" en minutes. */
const IMMINENT_MIN = 90

/** Fenêtre de recherche en jours. */
const WINDOW_DAYS = 14

const _fetchAllParoisses = async (): Promise<Paroisse[]> => {
  const payload = await getPayload()
  const res = await payload.find({
    collection: 'paroisses',
    limit: 50,
    sort: 'ordreAffichage',
    overrideAccess: false,
  })
  return res.docs
}

const fetchAllParoisses = unstable_cache(_fetchAllParoisses, ['paroisses'], { tags: ['paroisses'] })

const _fetchSpecialEvents = async (fromIso: string, toIso: string): Promise<Evenement[]> => {
  const payload = await getPayload()
  const res = await payload.find({
    collection: 'evenements',
    where: {
      and: [
        { statut: { equals: 'published' } },
        { dateDebut: { greater_than_equal: fromIso } },
        { dateDebut: { less_than_equal: toIso } },
        { categorie: { equals: 'messe-speciale' } },
      ],
    },
    sort: 'dateDebut',
    limit: 200,
    depth: 1,
    overrideAccess: false,
  })
  return res.docs
}

const fetchSpecialEvents = unstable_cache(_fetchSpecialEvents, ['next-mass-special-events'], {
  tags: ['evenements'],
  revalidate: 60,
})

const _fetchCancellationEvents = async (fromIso: string, toIso: string): Promise<Evenement[]> => {
  const payload = await getPayload()
  const res = await payload.find({
    collection: 'evenements',
    where: {
      and: [
        { dateDebut: { greater_than_equal: fromIso } },
        { dateDebut: { less_than_equal: toIso } },
        { categorie: { equals: 'annulation-messe' } },
      ],
    },
    sort: 'dateDebut',
    limit: 200,
    depth: 1,
    overrideAccess: false,
  })
  return res.docs
}

const fetchCancellationEvents = unstable_cache(
  _fetchCancellationEvents,
  ['next-mass-cancel-events'],
  { tags: ['evenements'], revalidate: 60 },
)

export async function getNextMass(opts: GetNextMassOptions): Promise<NextMassInfo | null> {
  const startMs = Date.now()
  const now = opts.now ?? new Date()

  // Récupère les paroisses
  let paroisses: Paroisse[]
  try {
    const all = await fetchAllParoisses()
    if (opts.paroisseSlug === 'toutes') {
      paroisses = all
    } else {
      paroisses = all.filter((p) => p.slug === opts.paroisseSlug)
    }
  } catch (err) {
    logger.warn({ err, paroisseSlug: opts.paroisseSlug }, 'getNextMass.fetchParoissesFailed')
    return null
  }

  if (paroisses.length === 0) {
    logger.warn(
      { paroisseSlug: opts.paroisseSlug, windowDays: WINDOW_DAYS },
      'horaires.next_mass.not_found',
    )
    return null
  }

  // Calcule la fenêtre [now, now + 14j] en ISO
  const fromIso = now.toISOString()
  const toDate = new Date(now.getTime() + WINDOW_DAYS * 86_400_000)
  const toIso = toDate.toISOString()

  // Récupère les événements spéciaux et annulations en parallèle
  const [specialEvents, cancellations] = await Promise.all([
    fetchSpecialEvents(fromIso, toIso).catch((err: unknown) => {
      logger.warn({ err }, 'getNextMass.fetchSpecialEventsFailed')
      return [] as Evenement[]
    }),
    fetchCancellationEvents(fromIso, toIso).catch((err: unknown) => {
      logger.warn({ err }, 'getNextMass.fetchCancellationEventsFailed')
      return [] as Evenement[]
    }),
  ])

  // Liste candidate de toutes les messes
  const candidates: {
    dateTime: Date
    info: Omit<NextMassInfo, 'dateTime' | 'imminent' | 'finished'>
  }[] = []

  for (const p of paroisses) {
    const rawHoraires = p.horairesActifs === 'ete' ? p.horairesEte : p.horairesHiver
    const parsed = rawHoraires ? HorairesSchema.safeParse(rawHoraires) : null
    const horaires = parsed?.success ? parsed.data : null

    const weekly = expandWeeklySchedule(
      p.slug,
      p.nom,
      p.couleur ?? null,
      horaires,
      now,
      WINDOW_DAYS,
    )

    for (const w of weekly) {
      // Vérifie annulation par clé arrondie
      const rounded = Math.round(w.dateTime.getTime() / 300_000) * 300_000
      let isCancelled = false
      // Recherche parmi les annulations qui concernent cette paroisse
      for (const ev of cancellations) {
        for (const pRef of ev.paroisses) {
          const pid = typeof pRef === 'object' ? pRef.id : pRef
          if (pid === p.id) {
            const evTs = new Date(ev.dateDebut).getTime()
            const evRounded = Math.round(evTs / 300_000) * 300_000
            if (evRounded === rounded) {
              isCancelled = true
              break
            }
          }
        }
        if (isCancelled) break
      }
      if (isCancelled) continue

      const parisDate = new Date(w.dateTime.getTime())

      // Détection fêtes / cas spéciaux
      const feast = getFeastForDate(parisDate)
      let label = w.label
      let couleurLiturgique: CouleurLiturgique | null = feast?.couleur ?? null
      let fete = feast?.nom ?? null

      // Premier vendredi
      if (isPremierVendredi(parisDate)) {
        label = 'Messe du premier vendredi'
      }

      // Vigile pascale
      if (isVigilePascale(parisDate)) {
        label = 'Vigile pascale'
        couleurLiturgique = 'blanc'
        fete = 'Vigile pascale'
      }

      // Nuit de Noël
      if (isNuitDeNoel(parisDate)) {
        label = 'Messe de la nuit de Noël'
        couleurLiturgique = 'blanc'
        fete = 'Noël'
      }

      // Solennité sur horaire régulier
      if (
        feast?.solennite &&
        (label === 'Messe dominicale' || label.startsWith('Messe de semaine'))
      ) {
        label = feast.nom
      }

      candidates.push({
        dateTime: w.dateTime,
        info: {
          paroisseSlug: p.slug,
          paroisseNom: p.nom,
          paroisseCouleur: p.couleur ?? null,
          paroisseLat: p.coordonneesGps?.lat ?? null,
          paroisseLng: p.coordonneesGps?.lng ?? null,
          paroisseAdresse: p.adresse ?? null,
          source: 'regulier',
          label,
          eventSlug: null,
          couleurLiturgique,
          fete,
        },
      })
    }
  }

  // Ajoute les événements spéciaux (payload)
  for (const ev of specialEvents) {
    const evDate = new Date(ev.dateDebut)
    const paroisseSlugs: string[] = []
    for (const pRef of ev.paroisses) {
      const p = typeof pRef === 'object' ? pRef : null
      if (p?.slug) paroisseSlugs.push(p.slug)
    }
    for (const slug of paroisseSlugs) {
      const paroisse = paroisses.find((p) => p.slug === slug)
      if (!paroisse) continue

      const feast = getFeastForDate(evDate)

      candidates.push({
        dateTime: evDate,
        info: {
          paroisseSlug: slug,
          paroisseNom: paroisse.nom,
          paroisseCouleur: paroisse.couleur ?? null,
          paroisseLat: paroisse.coordonneesGps?.lat ?? null,
          paroisseLng: paroisse.coordonneesGps?.lng ?? null,
          paroisseAdresse: paroisse.adresse ?? null,
          source: 'special',
          label: ev.titre,
          eventSlug: ev.slug ?? null,
          couleurLiturgique: feast?.couleur ?? null,
          fete: feast?.nom ?? null,
        },
      })
    }
  }

  // Surcharge : si un événement spécial chevauche un régulier (±30 min), on supprime le régulier
  const specialByParoisse = new Map<string, Date[]>()
  for (const c of candidates) {
    if (c.info.source === 'special') {
      const list = specialByParoisse.get(c.info.paroisseSlug) ?? []
      list.push(c.dateTime)
      specialByParoisse.set(c.info.paroisseSlug, list)
    }
  }

  const filtered = candidates.filter((c) => {
    if (c.info.source !== 'regulier') return true
    const specials = specialByParoisse.get(c.info.paroisseSlug)
    if (!specials) return true
    for (const s of specials) {
      if (Math.abs(c.dateTime.getTime() - s.getTime()) <= 30 * 60_000) {
        return false // Le spécial l'emporte
      }
    }
    return true
  })

  // Trie par dateTime croissant
  filtered.sort((a, b) => a.dateTime.getTime() - b.dateTime.getTime())

  // Cherche le premier non-finished
  const finishedThreshold = now.getTime() - MASSE_DUREE_MIN * 60_000
  let chosen = filtered.find((c) => c.dateTime.getTime() > finishedThreshold)

  // Tolérance : même si tout est "finished", on retourne le plus récent
  // (ne devrait jamais arriver avec 14j de fenêtre)
  chosen ??= filtered[filtered.length - 1]

  if (!chosen) {
    logger.warn(
      { paroisseSlug: opts.paroisseSlug, windowDays: WINDOW_DAYS },
      'horaires.next_mass.not_found',
    )
    return null
  }

  const diffMs = chosen.dateTime.getTime() - now.getTime()
  const imminent = diffMs > 0 && diffMs <= IMMINENT_MIN * 60_000
  const finished = chosen.dateTime.getTime() + MASSE_DUREE_MIN * 60_000 < now.getTime()

  // ISO avec offset Europe/Paris. toISOString() rend l'horloge UTC : il faut
  // projeter l'horloge murale en heure de Paris AVANT d'apposer l'offset,
  // sinon l'instant dérive de -2 h (bug « messe à 16 h 30 au lieu de 18 h 30 »,
  // trouvé par le persona test 2026-06-11).
  const offsetMin = getParisOffsetMinutes(chosen.dateTime)
  const offsetHour = Math.abs(Math.floor(offsetMin / 60))
  const offsetMinRem = Math.abs(offsetMin % 60)
  const offsetSign = offsetMin >= 0 ? '+' : '-'
  const offsetStr = `${offsetSign}${String(offsetHour).padStart(2, '0')}:${String(offsetMinRem).padStart(2, '0')}`
  const parisWallClock = new Date(chosen.dateTime.getTime() + offsetMin * 60_000)
  const isoWithOffset = parisWallClock.toISOString().replace('Z', offsetStr)

  const result: NextMassInfo = {
    ...chosen.info,
    dateTime: isoWithOffset,
    imminent,
    finished,
  }

  logger.debug(
    {
      paroisseSlug: opts.paroisseSlug,
      source: result.source,
      label: result.label,
      durationMs: Date.now() - startMs,
    },
    'horaires.next_mass.computed',
  )

  return result
}
