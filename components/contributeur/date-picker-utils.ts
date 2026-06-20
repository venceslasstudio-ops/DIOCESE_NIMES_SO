// Helpers calendrier du DatePicker FR (components/contributeur/date-picker.tsx).
// Aucune dépendance : Intl + Date natifs, semaine commençant le lundi.

export const WEEKDAYS = ['lun', 'mar', 'mer', 'jeu', 'ven', 'sam', 'dim'] as const

const pad = (n: number): string => String(n).padStart(2, '0')

/** Date locale → `YYYY-MM-DD` ou `YYYY-MM-DDTHH:mm` (format input natif). */
export function toValue(d: Date, withTime: boolean, time = '09:00'): string {
  const day = `${String(d.getFullYear())}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
  return withTime ? `${day}T${time}` : day
}

export interface ParsedValue {
  date: Date | null
  /** `HH:mm` si la valeur portait une heure. */
  time: string | null
}

/** Valeur input (`YYYY-MM-DD[THH:mm]`) → date locale + heure. */
export function fromValue(value: string): ParsedValue {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}:\d{2}))?/.exec(value)
  if (!m) return { date: null, time: null }
  const date = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  if (Number.isNaN(date.getTime())) return { date: null, time: null }
  return { date, time: m[4] ?? null }
}

export function sameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  )
}

export function addMonths(d: Date, delta: number): Date {
  return new Date(d.getFullYear(), d.getMonth() + delta, 1)
}

/** « juin 2026 » */
export function monthLabel(d: Date): string {
  return new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' }).format(d)
}

/** « ven. 12 juin 2026 » ou « ven. 12 juin 2026 · 18:30 » */
export function formatValueFr(d: Date, time?: string | null): string {
  const date = new Intl.DateTimeFormat('fr-FR', {
    weekday: 'short',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(d)
  return time ? `${date} · ${time.replace(':', 'h')}` : date
}

/**
 * Grille du mois : semaines de 7 cellules (lundi → dimanche), `null` pour
 * les cases hors mois.
 */
export function monthGrid(view: Date): (Date | null)[][] {
  const first = new Date(view.getFullYear(), view.getMonth(), 1)
  const daysInMonth = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate()
  // getDay() : 0 = dimanche → décalage lundi-first.
  const lead = (first.getDay() + 6) % 7
  const cells: (Date | null)[] = []
  for (let i = 0; i < lead; i += 1) cells.push(null)
  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push(new Date(view.getFullYear(), view.getMonth(), day))
  }
  while (cells.length % 7 !== 0) cells.push(null)
  const weeks: (Date | null)[][] = []
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7))
  return weeks
}
