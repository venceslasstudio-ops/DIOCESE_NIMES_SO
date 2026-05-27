import 'server-only'

/**
 * Sanitize un payload SVG côté serveur.
 *
 * Stratégie deux temps :
 *
 * 1. **sanitize** — un nettoyage regex retire les éléments les plus dangereux
 *    (script, foreignObject, handlers on*, javascript: URIs). Couvre les
 *    vecteurs classiques d'attaque SVG.
 *
 * 2. **isSvgSafe** — un check post-sanitize rejette le fichier entier si
 *    le moindre vecteur dangereux subsiste (defense in depth).
 *
 * Pourquoi pas DOMPurify+JSDOM : ce combo pèse ≈ 5 MiB dans le bundle
 * Cloudflare Worker, alors qu'on est sous la limite 10 MiB compressed.
 * Les uploads SVG sont rares (admin uniquement, trusted users) — un
 * nettoyage regex strict + reject-on-fail est un compromis acceptable.
 * À reconsidérer si on doit accepter du SVG public ou si l'allocation
 * de bundle Workers change.
 *
 * Implémentation idempotente : appeler deux fois donne le même résultat.
 */

const SCRIPT_TAG = /<script\b[^>]*>[\s\S]*?<\/script\s*>/gi
const FOREIGN_OBJECT_TAG = /<foreignObject\b[^>]*>[\s\S]*?<\/foreignObject\s*>/gi
const EVENT_HANDLER = /\s+on\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi
const JAVASCRIPT_URI =
  /\b(?:href|src|xlink:href)\s*=\s*("javascript:[^"]*"|'javascript:[^']*'|javascript:[^\s>]+)/gi
const DATA_URI_IN_LINK = /\b(?:href|src|xlink:href)\s*=\s*("data:[^"]*"|'data:[^']*')/gi

export function sanitizeSvg(input: string | Buffer): string {
  const raw = typeof input === 'string' ? input : input.toString('utf8')
  return raw
    .replace(SCRIPT_TAG, '')
    .replace(FOREIGN_OBJECT_TAG, '')
    .replace(EVENT_HANDLER, '')
    .replace(JAVASCRIPT_URI, '')
    .replace(DATA_URI_IN_LINK, '')
}

/**
 * Post-sanitization guard — rejects the SVG if any active content survived
 * (defense in depth against regex sanitize false negatives).
 */
export function isSvgSafe(svg: string): boolean {
  const lower = svg.toLowerCase()
  if (lower.includes('<script')) return false
  if (lower.includes('<foreignobject')) return false
  if (/\bon\w+\s*=/.test(lower)) return false
  if (lower.includes('javascript:')) return false
  if (/(?:href|src|xlink:href)\s*=\s*["']?\s*data\s*:/i.test(svg)) return false
  return true
}
