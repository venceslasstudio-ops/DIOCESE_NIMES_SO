const TZ = 'Europe/Paris'

/** « jeudi 12 juin » — date du jour en français, fuseau Paris. */
export function formatTodayFr(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: TZ,
  }).format(date)
}

/** Temps relatif court : « il y a 12 min », « il y a 3 h », « hier », « il y a 4 j », sinon « 12 juin ». */
export function formatRelativeFr(iso: string, now: Date = new Date()): string {
  const then = new Date(iso)
  if (Number.isNaN(then.getTime())) return ''
  const diffMin = Math.floor((now.getTime() - then.getTime()) / 60_000)
  if (diffMin < 1) return "à l'instant"
  if (diffMin < 60) return `il y a ${diffMin} min`
  const diffH = Math.floor(diffMin / 60)
  if (diffH < 24) return `il y a ${diffH} h`
  const diffJ = Math.floor(diffH / 24)
  if (diffJ === 1) return 'hier'
  if (diffJ < 7) return `il y a ${diffJ} j`
  return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', timeZone: TZ }).format(
    then,
  )
}

const HONORIFICS = /^(père|abbé|mgr|monseigneur|frère|sœur|soeur|don)$/i

/** Prénom d'affichage : premier mot du nom complet, honorifique conservé (« Père Olivier »). */
export function firstNameOf(nom: string): string {
  const parts = nom.trim().split(/\s+/).filter(Boolean)
  const first = parts[0]
  if (!first) return nom
  const second = parts[1]
  if (second && HONORIFICS.test(first)) return `${first} ${second}`
  return first
}

/** Accord simple singulier/pluriel : plural(2, 'élément') → « 2 éléments ». */
export function plural(count: number, singular: string, pluralForm?: string): string {
  const word = count > 1 ? (pluralForm ?? `${singular}s`) : singular
  return `${count} ${word}`
}
