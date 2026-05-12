import type { Horaires } from '../validation/horaires'
import { makeParisDate, getParisWeekday, getParisComponents } from './paris-time'

/** Représente une occurrence de messe générée à partir des horaires hebdomadaires. */
export interface MassCandidate {
  paroisseSlug: string
  paroisseNom: string
  paroisseCouleur: string | null
  dateTime: Date
  label: string
  source: 'regulier'
}

const DAY_NAME_MAP: Record<number, string> = {
  0: 'dimanche',
  1: 'lundi',
  2: 'mardi',
  3: 'mercredi',
  4: 'jeudi',
  5: 'vendredi',
  6: 'samedi',
}

/**
 * Décompose une chaîne "HH:MM" en {hour, minute}.
 */
function parseHeure(heure: string): { hour: number; minute: number } | null {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(heure)
  if (!m) return null
  return { hour: Number(m[1]), minute: Number(m[2]) }
}

/**
 * Étend les horaires hebdomadaires d'une paroisse sur une fenêtre de jours.
 * Tous les calculs sont en Europe/Paris.
 *
 * @param paroisseSlug  slug de la paroisse
 * @param paroisseNom   nom affiché
 * @param paroisseCouleur couleur identitaire (hex)
 * @param horaires      objet Horaires validé (été ou hiver selon horairesActifs)
 * @param startDate     Date de début de la fenêtre (incluse)
 * @param windowDays    nombre de jours à couvrir (défaut 14)
 */
export function expandWeeklySchedule(
  paroisseSlug: string,
  paroisseNom: string,
  paroisseCouleur: string | null,
  horaires: unknown,
  startDate: Date,
  windowDays = 14,
): MassCandidate[] {
  if (!horaires || typeof horaires !== 'object' || Array.isArray(horaires)) return []

  const h = horaires as Horaires
  const candidates: MassCandidate[] = []

  for (let offset = 0; offset < windowDays; offset++) {
    const current = new Date(startDate.getTime() + offset * 86_400_000)
    const weekday = getParisWeekday(current)
    const dayName = DAY_NAME_MAP[weekday]

    const { year, month, day } = getParisComponents(current)

    // Samedi spécial (champ top-level)
    if (dayName === 'samedi' && h.samedi) {
      const parsed = parseHeure(h.samedi)
      if (parsed) {
        candidates.push({
          paroisseSlug,
          paroisseNom,
          paroisseCouleur,
          dateTime: makeParisDate(year, month, day, parsed.hour, parsed.minute),
          label: 'Messe du samedi',
          source: 'regulier',
        })
      }
    }

    // Dimanche spécial (champ top-level)
    if (dayName === 'dimanche' && h.dimanche) {
      const parsed = parseHeure(h.dimanche)
      if (parsed) {
        candidates.push({
          paroisseSlug,
          paroisseNom,
          paroisseCouleur,
          dateTime: makeParisDate(year, month, day, parsed.hour, parsed.minute),
          label: 'Messe dominicale',
          source: 'regulier',
        })
      }
    }

    // Semaine (runtime guard car h vient d'un cast)
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
    if (h.semaine && Array.isArray(h.semaine)) {
      for (const entry of h.semaine) {
        if (entry.jour === dayName) {
          const parsed = parseHeure(entry.heure)
          if (parsed) {
            candidates.push({
              paroisseSlug,
              paroisseNom,
              paroisseCouleur,
              dateTime: makeParisDate(year, month, day, parsed.hour, parsed.minute),
              label: `Messe de semaine — ${shortDayName(dayName)}.`,
              source: 'regulier',
            })
          }
        }
      }
    }
  }

  return candidates
}

function shortDayName(day: string): string {
  const map: Record<string, string> = {
    lundi: 'lun',
    mardi: 'mar',
    mercredi: 'mer',
    jeudi: 'jeu',
    vendredi: 'ven',
    samedi: 'sam',
    dimanche: 'dim',
  }
  return map[day] ?? day
}
