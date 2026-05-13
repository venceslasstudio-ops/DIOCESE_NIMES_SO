# Architecture Search UI

## Composants

### SearchBar (layout global)

`components/search/search-bar.tsx` — Client Component rendu dans le layout frontend.

**Desktop (md+)** : input inline combobox avec dropdown `SearchHints`. Max-width 400px, s'étend au focus. Raccourci `/` affiché en hint.

**Mobile (<md)** : bouton icône loupe qui ouvre `SearchSheet` en plein écran avec slide-up.

### SearchSheet

`components/search/search-sheet.tsx` — Dialog plein-écran mobile. Focus trap sur l'input dès l'ouverture. Esc ferme.

### SearchHints

`components/search/search-hints.tsx` — Listbox de suggestions (max 5). Rendu déterministe par `activeIndex`, navigable au clavier.

### SearchFilters

`components/search/search-filters.tsx` — Groupes radio sémantiques (`fieldset`/`legend`). Sticky sur desktop. Compact sur mobile en tête de section résultats.

### SearchResultCard

`components/search/search-result-card.tsx` — Article cliquable. Highlight via `renderHighlightedSnippet` (anti-XSS, pas de `dangerouslySetInnerHTML`).

## Raccourcis clavier

| Raccourci          | Comportement                                        |
| ------------------ | --------------------------------------------------- |
| `/`                | Ouvre / focus la SearchBar desktop (hors input)     |
| `Cmd+K` / `Ctrl+K` | Ouvre / focus la SearchBar desktop                  |
| `Esc`              | Ferme hints / ferme sheet / blur input              |
| Flèche bas/haut    | Navigation dans les hints                           |
| `Entrée`           | Sélectionne le hit actif ou navigue vers /recherche |

## Synchronisation URL — filtres

`hooks/use-search-filters.ts` lit `useSearchParams()` et expose `setFilter` / `setFilters` / `resetFilters`. Chaque appel fait un `router.replace` (pas `push`) pour ne pas polluer l'historique. Le Server Component lit les query params pour `generateMetadata`.

## Dégradation gracieuse

- Si JS est désactivé, un `<form method="GET" action="/recherche">` visible via `<noscript>` permet la recherche.
- Si le provider n'est pas Meilisearch, l'API renvoie `degraded: true` → badge d'avertissement dans les résultats.
- Si l'API répond 503, un message d'erreur s'affiche ; les résultats précédents restent visibles.

## Anti-XSS highlight

`renderHighlightedSnippet` (lib/search/highlight-renderer.tsx) split les balises `<em>...</em>` et rend chaque segment via React (auto-escape). Aucun `dangerouslySetInnerHTML` n'est utilisé dans le rendu des résultats.
