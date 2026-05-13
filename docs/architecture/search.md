# Architecture — Search

## Vue d'ensemble

Le système de recherche utilise une abstraction `SearchProvider` qui permet de basculer entre :

- **Meilisearch** (prod, rapide, typo-tolerant)
- **PostgreSQL** (fallback, tsvector, dégradé)
- **Noop** (dev / CI, recherche désactivée)

```
┌─────────────────┐     ┌──────────────────┐     ┌─────────────────┐
│   UI / API      │────▶│ SearchProvider   │────▶│  Meilisearch    │
│   (8.9 / 8.10)  │     │   (abstraction)  │     │  (Fly.io)       │
└─────────────────┘     └──────────────────┘     └─────────────────┘
                               │
                               ▼
                        ┌──────────────────┐
                        │  PostgreSQL      │
                        │  (tsvector)      │
                        └──────────────────┘
```

## Schéma des index Meilisearch

| Index        | Searchable                | Filterable                                 | Sortable    | Ranking                                                              |
| ------------ | ------------------------- | ------------------------------------------ | ----------- | -------------------------------------------------------------------- |
| `annonces`   | title, body, tags         | paroisseSlug, categorie, tags, publishedAt | publishedAt | words, typo, proximity, attribute, sort, exactness, publishedAt:desc |
| `homelies`   | title, body               | paroisseSlug, categorie, publishedAt       | publishedAt | idem                                                                 |
| `evenements` | title, body, tags         | paroisseSlug, categorie, tags, publishedAt | publishedAt | + publishedAt:asc                                                    |
| `groupes`    | title, body, paroisseSlug | paroisseSlug, categorie, tags, publishedAt | publishedAt | idem                                                                 |

## Types

- `SearchDocument` : document à indexer
- `SearchQuery` : requête utilisateur + filtres
- `SearchHit` : résultat retourné
- `SearchResults` : liste de hits + métriques

## Factory

`getSearchProvider()` lit `SEARCH_PROVIDER` (env) et retourne l'instance adaptée.
L'instance est cachée en singleton (reset possible via `resetSearchProviderCache()`).

## Sécurité

- `MEILI_MASTER_KEY` : jamais déployée, 1Password uniquement
- `MEILI_ADMIN_KEY` : server-only (Cloudflare env)
- `MEILI_SEARCH_KEY` : public-safe (search uniquement)
