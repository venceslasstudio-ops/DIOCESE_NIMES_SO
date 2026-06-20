/**
 * Calcul calendaire des jours en Europe/Paris — source unique pour les
 * libellés relatifs « aujourd'hui / demain / dans X jours ».
 *
 * Pourquoi calendaire et non par durée : un écart de 40 h entre vendredi 18 h
 * et dimanche 10 h vaut « dans 2 jours » pour un humain, pas « dans 1 jour »
 * (bug relevé par l'audit personas — accueil et page paroisse divergeaient).
 */

import { getParisComponents } from './paris-time'

const MS_PER_DAY = 86_400_000

/**
 * Nombre de jours calendaires (Europe/Paris) entre `from` et `to`.
 * 0 = même jour, 1 = lendemain, négatif = `to` est dans le passé.
 * Insensible à l'heure : 23 h 59 → 00 h 01 le lendemain vaut 1.
 */
export function diffJoursCalendairesParis(from: Date, to: Date): number {
  const a = getParisComponents(from)
  const b = getParisComponents(to)
  return Math.round(
    (Date.UTC(b.year, b.month - 1, b.day) - Date.UTC(a.year, a.month - 1, a.day)) / MS_PER_DAY,
  )
}

/**
 * Libellé relatif calendaire : « aujourd'hui », « demain », « dans X jours ».
 * Les écarts négatifs (cible passée) sont bornés à « aujourd'hui » — les
 * usages (prochaine messe) ne visent que le futur proche.
 */
export function libelleJourRelatif(from: Date, to: Date): string {
  const jours = diffJoursCalendairesParis(from, to)
  if (jours <= 0) return "aujourd'hui"
  if (jours === 1) return 'demain'
  return `dans ${String(jours)} jours`
}
