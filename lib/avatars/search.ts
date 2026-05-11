/**
 * Recherche fuzzy minimaliste sur le catalogue de saints.
 *
 * Économie : ~200 B vs 12 kB de Fuse.js.
 * Si l'UX s'avère insuffisante → migrer vers Fuse.js (laisser un TODO).
 */

import type { SaintAvatar } from './types'

function normalize(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

export function searchSaints(query: string, saints: readonly SaintAvatar[]): SaintAvatar[] {
  const q = normalize(query)
  if (!q) return [...saints]

  const tokens = q.split(/\s+/).filter(Boolean)
  if (tokens.length === 0) return [...saints]

  return saints
    .map((s) => {
      const corpus = normalize([s.nom, s.nomCourt, ...s.motsCles].join(' '))
      const score = tokens.reduce((acc, t) => acc + (corpus.includes(t) ? 1 : 0), 0)
      const bonus = normalize(s.nomCourt) === q ? 2 : 0
      return { saint: s, score: score + bonus }
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.saint.nom.localeCompare(b.saint.nom))
    .map((x) => x.saint)
}
