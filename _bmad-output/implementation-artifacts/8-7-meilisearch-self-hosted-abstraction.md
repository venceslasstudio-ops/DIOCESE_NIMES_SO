# Story 8.7 : Provisioning Meilisearch self-hosted (Fly.io) + abstraction `SearchProvider` (Meilisearch / PostgreSQL fallback / noop) + ops runbook complet

Status: ready-for-dev

## Story

En tant que **lead technique qui doit fournir au reste du projet une couche de recherche full-text rapide (< 100 ms), tolérante aux fautes (typo, accents), filtrable, ranking pertinent, sans alourdir la dépendance Supabase / Cloudflare avec des features de search hors scope**,
je veux **provisionner une instance Meilisearch self-hosted sur Fly.io (région CDG, plan minimal), exposer une abstraction `SearchProvider` interne qui permet d'utiliser indifféremment Meilisearch / un fallback PostgreSQL (Supabase) / un noop (dev sans search), et livrer un runbook ops complet (provisioning, backup, restore, rotation token, upgrade, monitoring)**,
afin de **pouvoir activer/désactiver la recherche selon environnement, éviter le vendor lock-in, et garantir qu'aucune fonctionnalité downstream ne crash si Meilisearch est indisponible**.

## Contexte et dépendances

- **Pré-requis** :
  - Story 1.1 (bootstrap infra).
  - Story 1.13 (CI/CD env vars).
  - Story 1.3 (Postgres Supabase — pour fallback `pg_trgm`).
- **Couplages** :
  - Story 8.8 (indexation des collections — consommatrice).
  - Story 8.9 (UI search bar — consommatrice).
  - Story 8.10 (recherche vocale — consommatrice).
- **Source de vérité** :
  - Une instance Meilisearch hébergée sur Fly.io (région `cdg` Paris).
  - Token master + token search-only (scoped read).
  - Index Meilisearch nommés `annonces`, `homelies`, `evenements`, `groupes` (mais l'indexation elle-même est en story 8.8).
- **Hors-périmètre** :
  - Indexation effective (8.8).
  - UI résultats (8.9).
  - Recherche vocale (8.10).
  - Multi-tenancy (1 seule instance, 1 seul projet).
  - Cluster HA Meilisearch (single-node suffit pour 5 paroisses).

## Acceptance Criteria

1. **AC-1 — Provisioning Fly.io** :
   - App Fly.io créée : `paroisse-nimes-sud-search`.
   - Région : `cdg` (Paris), backup region documentée (`mrs` Marseille).
   - VM : `shared-cpu-1x`, RAM 512 MB initial (upgrade possible).
   - Volume persistant : `meilisearch_data` 1 GB initial.
   - Image Docker : `getmeili/meilisearch:v1.10` (épingler version, pas `latest`).
   - Variables d'environnement Fly :
     - `MEILI_MASTER_KEY` (généré via `openssl rand -hex 32`, stocké uniquement en `fly secrets`).
     - `MEILI_ENV=production`.
     - `MEILI_HTTP_ADDR=0.0.0.0:7700`.
     - `MEILI_NO_ANALYTICS=true` (privacy).
     - `MEILI_LOG_LEVEL=INFO`.
     - `MEILI_DB_PATH=/data/meili_data`.
   - Healthcheck Fly : `GET /health` → 200 (HTTP timeout 10 s).
   - Concurrency Fly : `soft_limit=20, hard_limit=25`.
   - Auto-stop : non (latence cold start inacceptable).
   - **Fichier `infrastructure/fly/search/fly.toml`** committé.
   - **Fichier `infrastructure/fly/search/Dockerfile`** (extends image officielle).

2. **AC-2 — Tokens & sécurité** :
   - Master key : utilisée **uniquement** par les ops admin (jamais en runtime app).
   - Token search-only : créé via API Meilisearch `POST /keys` :
     - `actions: ['search']`.
     - `indexes: ['*']`.
     - `expiresAt: null` (à rotater manuellement annuellement, runbook).
   - Token admin (indexing) : créé via `POST /keys` :
     - `actions: ['documents.add', 'documents.delete', 'documents.get', 'indexes.create', 'indexes.update', 'settings.update', 'tasks.get']`.
     - `indexes: ['annonces', 'homelies', 'evenements', 'groupes']`.
     - `expiresAt: null` (rotation 6 mois).
   - Stockage tokens :
     - `MEILI_SEARCH_KEY` (lecture, exposé client OK).
     - `MEILI_ADMIN_KEY` (écriture, server-only).
     - `MEILI_MASTER_KEY` (ops, jamais déployé).
   - Tous validés Zod dans `lib/env.ts`.

3. **AC-3 — Réseau & TLS** :
   - Fly.io expose en HTTPS automatique via `paroisse-nimes-sud-search.fly.dev`.
   - **Custom domain optionnel** : `search.nimes-sud.catholique.fr` (DNS CNAME → Fly app + certificat Fly). À documenter mais pas requis MVP.
   - CORS Meilisearch : restreindre via setting `MEILI_HTTP_ADDR` + reverse proxy si nécessaire. Par défaut Meilisearch accepte tous CORS — acceptable car token search-only est sandbox.
   - **Pas d'IP whitelist** côté Meilisearch (Cloudflare Workers ont des IPs dynamiques).

4. **AC-4 — Abstraction `SearchProvider`** :
   - Fichier : `lib/search/provider.ts`.
   - Interface :
     ```ts
     export interface SearchDocument {
       id: string
       indexName: 'annonces'|'homelies'|'evenements'|'groupes'
       title: string
       body: string                            // texte plein, déjà sanitized
       paroisseSlug?: string
       categorie?: string
       tags?: string[]
       url: string                              // URL canonique app
       publishedAt: number                      // unix ms
       extra?: Record<string, unknown>
     }
     export interface SearchQuery {
       q: string                                // requête utilisateur
       indexes?: string[]                       // défaut: tous
       filters?: { paroisseSlug?: string; categorie?: string; tags?: string[]; publishedAfter?: number }
       limit?: number                           // défaut 20, max 50
       offset?: number
       highlight?: boolean                      // défaut true
     }
     export interface SearchHit {
       id: string
       indexName: string
       title: string
       snippet: string                          // body tronqué + highlight
       url: string
       score?: number
       paroisseSlug?: string
       categorie?: string
       publishedAt: number
     }
     export interface SearchResults {
       hits: SearchHit[]
       totalHits: number
       processingTimeMs: number
       query: string
     }
     export interface SearchProvider {
       readonly name: 'meilisearch'|'postgres'|'noop'
       indexDocuments(docs: SearchDocument[]): Promise<{ taskId?: string; count: number }>
       deleteDocuments(indexName: string, ids: string[]): Promise<{ count: number }>
       deleteByQuery(indexName: string, filter: string): Promise<void>
       search(query: SearchQuery): Promise<SearchResults>
       healthCheck(): Promise<{ ok: boolean; latencyMs: number; version?: string }>
       initializeIndexes(): Promise<void>      // crée index, set ranking rules, set searchable attrs, etc.
     }
     ```
   - Implémentations :
     - **`lib/search/providers/meilisearch.ts`** : utilise `meilisearch` SDK officiel.
     - **`lib/search/providers/postgres.ts`** : fallback utilisant `pg_trgm` + `tsvector` Postgres (Supabase) — performance dégradée acceptable.
     - **`lib/search/providers/noop.ts`** : retourne hits vides, log warning.
   - Factory `lib/search/get-provider.ts` (sélection selon env `SEARCH_PROVIDER=meilisearch|postgres|noop`, défaut `meilisearch` en prod, `postgres` ou `noop` en dev).

5. **AC-5 — Configuration Meilisearch (index settings)** :
   - Fichier : `lib/search/providers/meilisearch-settings.ts`.
   - Pour chaque index :
     - **Annonces** :
       - `searchableAttributes: ['title', 'body', 'tags']`.
       - `filterableAttributes: ['paroisseSlug', 'categorie', 'tags', 'publishedAt']`.
       - `sortableAttributes: ['publishedAt']`.
       - `rankingRules: ['words', 'typo', 'proximity', 'attribute', 'sort', 'exactness', 'publishedAt:desc']`.
       - `synonyms: { 'messe': ['eucharistie'], 'curé': ['pretre'], 'eglise': ['église', 'eglise', 'paroisse'] }` (sans accents pour robustesse).
       - `stopWords: ['le', 'la', 'les', 'de', 'du', 'des', 'et', 'à', 'pour', 'sur', 'en', 'dans']`.
       - `typoTolerance.minWordSizeForTypos.oneTypo: 4`, `twoTypos: 8`.
     - **Homélies** : pareil + `searchableAttributes: ['title', 'body']`, ranking par `dateHomelie:desc`.
     - **Evenements** : `filterableAttributes` ajoute `dateDebut`, ranking par `dateDebut:asc`.
     - **Groupes** : `searchableAttributes: ['title', 'body', 'paroisseSlug']`.
   - Configuration appliquée via `initializeIndexes()` (idempotent — re-run sans casser).

6. **AC-6 — Provider PostgreSQL fallback** :
   - Schéma : ajouter colonne `search_tsv` (tsvector) à chaque table source (Annonces, Homelies, Evenements, Groupes) via migration.
   - Index GIN sur `search_tsv` + `pg_trgm` index sur `title`.
   - Helpers SQL en raw query (via Payload sql helper ou pg client direct).
   - `search()` exécute :
     ```sql
     SELECT id, title, ts_headline('french', body, query) AS snippet, ts_rank(search_tsv, query) AS rank
     FROM annonces, plainto_tsquery('french', $1) query
     WHERE search_tsv @@ query AND statut = 'publiee'
     ORDER BY rank DESC LIMIT $2 OFFSET $3
     ```
   - Performances : acceptables jusqu'à ~ 10k docs (5 paroisses = très loin).
   - Inconvénient : typo tolerance limitée (pg_trgm) vs Meilisearch.
   - Implémenté **complet** mais non utilisé par défaut en prod.

7. **AC-7 — Provider noop** :
   - Retourne `hits: [], totalHits: 0`.
   - Log debug une seule fois au boot.
   - Utilisé en CI / dev local sans Meilisearch.

8. **AC-8 — Setup script ops** :
   - Script `scripts/search/init-meilisearch.ts` :
     - Crée tokens (master → search/admin) — instructions interactives.
     - Initialise les 4 index avec settings.
     - Affiche tokens à copier dans secrets Fly + plateforme.
   - Script `scripts/search/rotate-tokens.ts` :
     - Génère nouveau token admin/search.
     - Affiche pour update env.
     - Désactive ancien après confirmation.
   - Script `scripts/search/backup-meilisearch.ts` :
     - Trigger snapshot Meilisearch (`POST /snapshots` ou dump via `fly ssh`).
     - Upload vers Supabase Storage `backups/meilisearch/<date>.snapshot`.
     - Rotation : garde 7 derniers.
   - Tous les scripts en TypeScript, exécutables via `pnpm tsx scripts/search/...`.

9. **AC-9 — Monitoring & alerting** :
   - Healthcheck route interne : `GET /api/internal/search/health` (auth admin) → retourne `provider.healthCheck()`.
   - Cron 5 min : `app/api/cron/search-health/route.ts` → vérifie Meilisearch up → si down 3× consécutifs → log error level + AuditLog.
   - Métriques exportables : `search.health.latency_ms`, `search.health.ok_count`, `search.queries.processingTime_ms` (en story 8.9).
   - Fly.io metrics (CPU, RAM, disk) disponibles dashboard — runbook documente.

10. **AC-10 — Backup & restore** :
    - **Backup** : snapshot quotidien à 02h Europe/Paris via cron Cloudflare → script `backup-meilisearch.ts`.
    - **Restore** : procédure documentée (`fly ssh console`, copier snapshot, restart container).
    - **Test de restore** : 1 fois pendant cette story (preview env), capture jointe au PR.

11. **AC-11 — Tests** :
    - **Unit** :
      - `lib/search/providers/meilisearch.test.ts` (mock SDK, search/index/delete/init).
      - `lib/search/providers/postgres.test.ts` (db de test, tsvector).
      - `lib/search/providers/noop.test.ts`.
    - **Integration** :
      - `tests/integration/search-provider-meilisearch.test.ts` (lancement Meilisearch via Docker testcontainers — si trop coûteux, mock SDK + tests unit étendus).
      - `tests/integration/search-fallback-postgres.test.ts` : Meilisearch down → fallback Postgres → résultats cohérents.
    - **Smoke** : script `scripts/search/smoke-test.ts` lance 10 queries connues → vérifie résultats.

12. **AC-12 — Documentation** :
    - `docs/ops/search-runbook.md` :
      - Provisioning Fly initial (commandes étape par étape).
      - Création tokens.
      - Initialisation index.
      - Upgrade version Meilisearch.
      - Rotation tokens.
      - Backup/restore.
      - Que faire si Meilisearch down ? (fallback automatique, alerte, restart).
      - Coûts mensuels estimés (~ 2 € Fly).
    - `docs/architecture/search.md` :
      - Architecture provider abstraction.
      - Schéma index Meilisearch.
      - Fallback PostgreSQL.
    - ADR-045 : « Search : Meilisearch self-hosted Fly.io vs Algolia/Typesense cloud ». Justifier coût + souveraineté données.
    - ADR-046 : « Abstraction SearchProvider pour vendor agnostic ».

## Tasks / Subtasks

- [ ] **Task 1 — Provisioning Fly.io** (AC #1, #2, #3)
  - [ ] 1.1 `fly launch` + `fly.toml` + `Dockerfile` committés.
  - [ ] 1.2 Master key généré + stocké en `fly secrets set`.
  - [ ] 1.3 Volume persistant créé (`fly volumes create meilisearch_data --size 1 --region cdg`).
  - [ ] 1.4 Premier deploy + healthcheck OK.
  - [ ] 1.5 Tokens search + admin créés via API.
- [ ] **Task 2 — Abstraction** (AC #4, #5, #6, #7)
  - [ ] 2.1 Interface `lib/search/provider.ts` + types.
  - [ ] 2.2 Implementation Meilisearch + settings.
  - [ ] 2.3 Implementation Postgres fallback + migration tsvector.
  - [ ] 2.4 Implementation noop.
  - [ ] 2.5 Factory.
  - [ ] 2.6 Env vars Zod (`lib/env.ts`).
- [ ] **Task 3 — Scripts ops** (AC #8, #10)
  - [ ] 3.1 `init-meilisearch.ts`.
  - [ ] 3.2 `rotate-tokens.ts`.
  - [ ] 3.3 `backup-meilisearch.ts`.
  - [ ] 3.4 `smoke-test.ts`.
- [ ] **Task 4 — Monitoring** (AC #9)
  - [ ] 4.1 Route health interne.
  - [ ] 4.2 Cron 5 min healthcheck.
  - [ ] 4.3 AuditLog si down 3× consécutifs.
- [ ] **Task 5 — Backup quotidien** (AC #10)
  - [ ] 5.1 Cron Cloudflare 02h.
  - [ ] 5.2 Wiring `backup-meilisearch.ts`.
  - [ ] 5.3 Rotation 7 jours.
  - [ ] 5.4 Test de restore en preview (capture).
- [ ] **Task 6 — Tests** (AC #11)
  - [ ] 6.1 Unit providers.
  - [ ] 6.2 Integration (mock SDK / testcontainers).
  - [ ] 6.3 Smoke test script.
- [ ] **Task 7 — Documentation** (AC #12)
  - [ ] 7.1 `docs/ops/search-runbook.md`.
  - [ ] 7.2 `docs/architecture/search.md`.
  - [ ] 7.3 ADR-045 + ADR-046.

## Dev Notes

### Pourquoi Meilisearch (vs Algolia / Typesense / Elasticsearch) ?

- **Algolia** : excellent mais coût rapidement prohibitif (5 paroisses = peu de docs, mais quota free limité).
- **Typesense** : équivalent technique de Meilisearch, écosystème un peu moins mature, choix légitime mais Meilisearch a meilleure DX française (équipe Meili).
- **Elasticsearch** : trop lourd pour le besoin (5 paroisses, ~ 1k docs prévus).
- **PostgreSQL ts_vector** : suffit pour 1k docs, choisi comme **fallback** mais Meilisearch offre meilleure typo tolerance + ranking out-of-the-box.
- **Meilisearch self-hosted** : souveraineté, coût marginal (~ 2 € Fly), upgrade contrôlé. **Choix retenu**.

### Fly.io vs Railway vs Render

- Fly : excellent prix/perf, région Paris, volumes persistants.
- Railway : plus cher pour persistent volumes.
- Render : pareil.
- **Fly retenu**.

### Coûts

- Fly shared-cpu-1x 512 MB : ~ 2 €/mois.
- Volume 1 GB : ~ 0.15 €/mois.
- Total : ~ 2-3 €/mois (acceptable).

### Pourquoi `meilisearch:v1.10` épinglé

- Eviter upgrades silencieux qui cassent compat API.
- Procédure upgrade documentée runbook.

### Fallback Postgres : justification

- Cas où Meilisearch est down (preview, panne Fly).
- Évite que `/recherche` retourne 500.
- Performance dégradée acceptable (pas de typo tolerance forte).
- Coût : 0 (Supabase déjà payé).
- ADR-046 documente.

### Sécurité tokens

- Master key : **jamais** déployée. Stockée chiffrée localement (1Password).
- Search key : public-side OK (limité à actions search).
- Admin key : server-only (env var Cloudflare).

### Pièges à éviter

- ❌ Ne **PAS** mettre `MEILI_MASTER_KEY` dans env Cloudflare (juste search + admin).
- ❌ Ne **PAS** désactiver healthcheck Fly.
- ❌ Ne **PAS** oublier le volume persistant (sinon data perdue à redéploy).
- ❌ Ne **PAS** utiliser `latest` tag Docker.
- ⚠️ Penser à activer `MEILI_NO_ANALYTICS=true` (privacy par défaut).
- ⚠️ Si Fly app stop auto : DÉSACTIVER (cold start 10-20 s inacceptable pour search).

### Project Structure Notes

```
infrastructure/fly/search/
  fly.toml
  Dockerfile
  README.md                                          (provisioning quick start)
lib/search/
  provider.ts                                        (interface)
  providers/
    meilisearch.ts
    meilisearch-settings.ts
    postgres.ts
    noop.ts
    get-provider.ts
lib/env.ts                                           (modifié — env vars)
scripts/search/
  init-meilisearch.ts
  rotate-tokens.ts
  backup-meilisearch.ts
  smoke-test.ts
app/api/internal/search/health/route.ts              (nouveau)
app/api/cron/search-health/route.ts                  (nouveau)
migrations/<timestamp>-search-tsvector.ts            (nouveau — fallback)
docs/ops/search-runbook.md
docs/architecture/search.md
docs/decisions/ADR-045-search-meilisearch-fly.md
docs/decisions/ADR-046-search-provider-abstraction.md
tests/unit/lib/search/providers/*.test.ts
tests/integration/search-provider-meilisearch.test.ts
tests/integration/search-fallback-postgres.test.ts
wrangler.toml                                         (modifié — cron 5min + 02h)
```

### References

- [Meilisearch docs](https://www.meilisearch.com/docs).
- [Fly.io docs](https://fly.io/docs).
- [CLAUDE.md] — env vars Zod obligatoires.

### Library/Framework Requirements

- `meilisearch` (SDK officiel, nouveau).
- `pg` ou réutiliser pool Payload (déjà au projet) pour fallback.

### Testing Requirements

- Vitest unit (mock SDK).
- Integration optionnelle avec testcontainers Meilisearch (acceptable de skip CI si trop lourd, run local).
- Coverage ≥ **85 %** sur `lib/search/*`.

## Security Requirements

- Master key jamais déployée.
- Tokens scoped (search vs admin).
- Rotation 6/12 mois documentée.
- TLS Fly.io automatique.
- Audit log sur init/rotation/backup.
- `MEILI_NO_ANALYTICS=true`.

## Performance Budget

- Healthcheck `< 500 ms`.
- Search query end-to-end `< 100 ms` p95 (Meilisearch).
- Search query Postgres fallback `< 400 ms` p95.

## Observability Requirements

- Pino : `search.health.ok/degraded`, `search.query.duration`, `search.index.duration`.
- Métriques exportées (Fly stats + app stats).
- AuditLogs sur init/backup/rotation.

## Quality Gates (Definition of Done)

**Code & Build**
- [ ] `pnpm lint` 0 erreur
- [ ] `pnpm typecheck` 0 erreur
- [ ] `pnpm build:cf` pass
- [ ] Migration tsvector appliquée

**Tests & Coverage**
- [ ] `pnpm test` 100 % vert
- [ ] Coverage ≥ 85 % sur `lib/search/*`
- [ ] Smoke test script vert

**Ops**
- [ ] Fly app provisionnée + healthcheck OK
- [ ] Volume persistant créé
- [ ] Tokens créés + stockés (1Password + env)
- [ ] Backup quotidien testé (capture restore en preview)
- [ ] Wrangler crons configurés (healthcheck 5min + backup 02h)

**Sécurité**
- [ ] Master key hors déploiement
- [ ] Tokens scoped vérifiés
- [ ] `MEILI_NO_ANALYTICS` activé

**Documentation**
- [ ] `docs/ops/search-runbook.md` complet (provisioning, rotation, backup/restore, coûts)
- [ ] `docs/architecture/search.md` complet
- [ ] ADR-045 + ADR-046

**PR**
- [ ] Capture Fly dashboard (healthy)
- [ ] Capture résultat smoke test (10 queries)
- [ ] Capture restore réussi en preview
- [ ] Healthcheck route response screenshot

## Dev Agent Record

### Agent Model Used
_À remplir._

### Debug Log References
_À remplir._

### Completion Notes List
_À remplir._

### File List
_À remplir._

### Review Findings
_À remplir._

## Change Log
- 2026-05-12 : Story créée pour Epic 8.
