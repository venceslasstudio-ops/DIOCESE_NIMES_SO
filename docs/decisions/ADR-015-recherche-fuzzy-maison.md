# ADR-015 — Recherche fuzzy maison sans Fuse.js

## Contexte

La galerie d'avatars saints (story 6.2) nécessite une recherche textuelle par nom, nom court et mots-clés. L'évaluation a porté sur deux options :

1. **Fuse.js** — bibliothèque mature de recherche fuzzy ( ~12 kB gzip).
2. **Implémentation maison** — normalisation + match token par token (~200 B).

## Décision

Nous implémentons la recherche **maison** dans `lib/avatars/search.ts`.

## Conséquences

### Positives

- **Économie de bundle** : ~200 B vs 12 kB de Fuse.js.
- **Zéro dépendance runtime** : pas de risque de vulnérabilité ou de breaking change.
- **Contrôle total** : scoring simple et prévisible (tokens présents dans le corpus).
- **Performance** : < 5 ms pour 32 entrées (CPU négligeable).

### Négatives

- **Moins puissante que Fuse.js** : pas de distance d'édition (Levenshtein), pas de tolérance aux fautes de frappe complexes.
- **Maintenance** : si l'UX s'avère insuffisante, il faudra migrer manuellement.

## Critères de migration vers Fuse.js

Nous réévaluerons si l'une des conditions suivantes est constatée en production :

- Plus de 100 saints dans le catalogue (la recherche maison scale mal au-delà de ~200 entrées).
- Retours utilisateurs : > 5 % des recherches ne trouvent pas le saint attendu.
- Besoin de fonctionnalités avancées : suggestion autocomplete, highlight des matchs, etc.

## Implémentation

```ts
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
```

## Références

- `lib/avatars/search.ts`
- Story 6.2 (AC-8 — Recherche fuzzy)
