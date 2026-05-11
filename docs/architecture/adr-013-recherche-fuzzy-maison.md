# ADR-013 — Recherche fuzzy sur le catalogue saints : implémentation maison vs Fuse.js

**Date :** 2026-05-11
**Statut :** Accepté
**Contexte :** Story 6.2 — filtrage de la galerie d'avatars saints

## Décision

La recherche fuzzy sur le catalogue de 32 saints est implémentée avec une fonction
minimaliste (`lib/avatars/search.ts`, ~200 B) et **pas** avec Fuse.js.

## Implémentation

```ts
function normalize(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
}
// Score : somme(token ∈ corpus) + bonus exact-match nomCourt
// Sort : score DESC, puis nom ASC
```

Algorithme : normalisation NFD + tokens + scoring simple + bonus exact. Couverture assurée
par les `motsCles` de chaque entrée (variantes orthographiques incluses).

## Raisons

### Taille du bundle

Fuse.js pèse ~12 kB gzip. La page galerie cible ≤ 14 kB JS total. Ajouter Fuse.js
consommerait 85 % du budget JS pour une fonctionnalité non critique.

### Corpus réduit

32 entrées max — la recherche linéaire O(n) est imperceptible (< 1 ms mesurée).
Fuse.js est conçu pour des corpus de milliers d'entrées avec index inversé.

### Pas de dépendance runtime supplémentaire

Zero nouvelle dépendance = zéro surface d'attaque, zéro update tracking.

## Conditions de migration vers Fuse.js

Si l'UX s'avère insuffisante à l'usage (retours utilisateurs, recherche par mots-clés
composés ratant des résultats attendus), migrer vers Fuse.js est trivial :

```ts
// Remplacement de lib/avatars/search.ts
import Fuse from 'fuse.js'
const fuse = new Fuse(saints, {
  keys: ['nom', 'nomCourt', 'motsCles'],
  threshold: 0.4,
})
export function searchSaints(query: string, saints: readonly SaintAvatar[]) {
  return fuse.search(query).map((r) => r.item)
}
```

TODO : si taux de rebond sur la recherche galerie > 30 % → évaluer Fuse.js.

## Alternatives rejetées

- **Fuse.js** : 12 kB gzip, overkill pour 32 entrées, dépendance externe.
- **MiniSearch** : 6 kB, plus léger mais inutile pour ce corpus.
- **API-side search** : latence réseau pour 32 entrées — absurde.
