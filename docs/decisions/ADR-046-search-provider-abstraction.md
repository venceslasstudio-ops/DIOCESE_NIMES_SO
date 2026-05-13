# ADR-046 : Abstraction SearchProvider pour vendor agnostic

## Contexte

Pour éviter le lock-in sur Meilisearch et garantir la résilience, le projet doit pouvoir basculer de moteur de recherche sans toucher au code consommateur.

## Décision

Créer une interface `SearchProvider` avec 3 implémentations :

- `MeilisearchProvider` — moteur principal
- `PostgresProvider` — fallback PostgreSQL (tsvector)
- `NoopProvider` — dev / CI (recherche désactivée)

## Interface

```ts
interface SearchProvider {
  readonly name: 'meilisearch' | 'postgres' | 'noop'
  indexDocuments(docs: SearchDocument[]): Promise<{ taskId?: string; count: number }>
  deleteDocuments(indexName: string, ids: string[]): Promise<{ count: number }>
  deleteByQuery(indexName: string, filter: string): Promise<void>
  search(query: SearchQuery): Promise<SearchResults>
  healthCheck(): Promise<{ ok: boolean; latencyMs: number; version?: string }>
  initializeIndexes(): Promise<void>
}
```

## Sélection

Factory `getSearchProvider()` lit `SEARCH_PROVIDER` (env var) :

- `meilisearch` → utilise `MEILI_HOST` + `MEILI_ADMIN_KEY`
- `postgres` → utilise Payload DB adapter (déjà connecté)
- `noop` (défaut dev) → retourne hits vides

## Conséquences

- Le code UI/API de recherche (stories 8.8–8.10) ne dépend que de `SearchProvider`.
- En cas de panne Meilisearch, un simple changement d'env var suffit pour basculer.
- Tests indépendants du provider réel (mock / noop).
