import 'server-only'

import createDOMPurify from 'dompurify'
import { JSDOM } from 'jsdom'

/**
 * Sanitize un payload SVG côté serveur.
 *
 * Les SVG peuvent embarquer du JavaScript (`<script>`) ou des handlers DOM
 * (`onclick`, `onload`…). Avant tout stockage dans Supabase Storage, on
 * passe le contenu dans DOMPurify (avec un JSDOM virtuel) en mode `SVG`
 * strict, qui retire scripts + handlers événements + protocoles dangereux.
 *
 * Implémentation idempotente : appeler deux fois donne le même résultat.
 */
// JSDOM expose une `Window` partielle ; DOMPurify accepte un `WindowLike`
// plus restrictif. Le cast est sûr en pratique (DOMPurify n'utilise qu'une
// poignée de propriétés DOM), mais inexpressible en types stricts.
/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-argument */
const window: any = new JSDOM('').window
const purifier = createDOMPurify(window)
/* eslint-enable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-argument */

const SVG_CONFIG = {
  USE_PROFILES: { svg: true, svgFilters: true },
  FORBID_TAGS: ['script', 'foreignObject'],
  // DOMPurify's SVG profile already strips all on* event handlers; this list
  // is an extra layer for defence-in-depth, not the primary protection.
  FORBID_ATTR: [
    'onload',
    'onclick',
    'onerror',
    'onmouseover',
    'onfocus',
    'onblur',
    'onkeydown',
    'onkeyup',
    'onkeypress',
    'onmousedown',
    'onmouseup',
    'onmouseenter',
    'onmouseleave',
    'onmouseout',
    'onanimationend',
    'onanimationstart',
    'onbegin',
    'onend',
    'onrepeat',
    'onfocusin',
    'onfocusout',
  ],
  ADD_URI_SAFE_ATTR: ['xmlns'],
  KEEP_CONTENT: false,
}

export function sanitizeSvg(input: string | Buffer): string {
  const raw = typeof input === 'string' ? input : input.toString('utf8')
  return purifier.sanitize(raw, SVG_CONFIG)
}

/**
 * Post-sanitization guard — rejects the SVG if any active content
 * survived DOMPurify (defence-in-depth against DOMPurify false negatives).
 */
export function isSvgSafe(svg: string): boolean {
  const lower = svg.toLowerCase()
  // Inline scripts
  if (lower.includes('<script')) return false
  // Event handlers — \b catches start-of-tag and mid-attribute positions
  if (/\bon\w+\s*=/.test(lower)) return false
  // javascript: in any attribute value
  if (lower.includes('javascript:')) return false
  // data: URIs with executable payloads in href / xlink:href / src
  if (/(?:href|src)\s*=\s*["']?\s*data\s*:/i.test(svg)) return false
  return true
}
