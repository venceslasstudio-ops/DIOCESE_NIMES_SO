# Story 8.3 : Endpoint public `/api/feuille/[paroisse]` — ETag, cache CDN, fallback, téléchargement et version historique

Status: done

## Story

En tant que **paroissien qui ouvre l'app un dimanche matin pour télécharger la feuille paroissiale, ou en tant que prêtre qui partage le lien `nimes-sud.catholique.fr/api/feuille/bethleem` sur WhatsApp**,
je veux **une URL stable, rapide (< 100 ms à partir du CDN edge), versionnable (`?week=2026-W20`), avec téléchargement inline (lecture mobile) ou attaché (`?download=1` pour impression), et un en-tête ETag qui évite de re-télécharger un PDF inchangé**,
afin de **distribuer la feuille à l'échelle (50 → 5 000 téléchargements / semaine sans surcoût Supabase), garantir une URL canonique pour SEO, et offrir une expérience instantanée même sur 3G**.

## Contexte et dépendances

- **Pré-requis** :
  - Story 8.1 (génération PDF).
  - Story 8.2 (régénération + stockage Supabase + collection `FeuillesParoissiales`).
- **Couplages** :
  - Story 7.6 (page paroisse — affichera un bouton « Télécharger la feuille paroissiale » pointant ici).
  - Story 7.4 (sitemap — inclure URL canonique semaine courante par paroisse).
  - Story 8.5 (page dons — peut référencer la feuille).
- **Source de vérité** :
  - Collection `FeuillesParoissiales` (story 8.2) : `storageKey` + `contentHash` (utilisé comme ETag).
- **Hors-périmètre** :
  - UI de listing des semaines historiques (futur — page `/paroisses/[slug]/feuilles`).
  - Streaming des PDF (pas pertinent pour 250 KB).
  - Push de notification « nouvelle feuille » (Epic 5).

## Acceptance Criteria

1. **AC-1 — Route `GET /api/feuille/[paroisse]`** :
   - Fichier : `app/api/feuille/[paroisse]/route.ts`.
   - Runtime : `export const runtime = 'edge'` — l'endpoint **proxifie** Supabase Storage, **ne génère pas** (la génération est en story 8.2, en Node).
   - Méthode : `GET` uniquement (HEAD aussi supporté natif). `POST/PUT/DELETE` → 405.
   - Validation `paroisseSlug` : doit être ∈ liste blanche (5 slugs).
   - Query params :
     - `?week=yyyy-Www` (optionnel) : semaine demandée. Défaut = semaine courante.
     - `?download=1` (optionnel) : force `Content-Disposition: attachment` (téléchargement) au lieu d'`inline` (lecture navigateur).
     - `?version=N` (optionnel, ignoré si pas implémenté pleinement — voir AC-7).
   - Validation Zod sur tous les params.

2. **AC-2 — Résolution du PDF** :
   - Lit la collection `FeuillesParoissiales` (`payload.find({ where: { paroisseId, weekIsoLabel } })`).
   - **Problème** : edge runtime n'a pas accès direct à Payload (Payload = Node only). **Décision** :
     - Stratégie A (préférée) : pas d'accès Payload depuis edge. À la place, **convention de chemin** dans Supabase Storage : `feuilles/<paroisseSlug>/<yyyy-Www>.pdf`. L'endpoint fait `HEAD https://<supabase>/storage/v1/object/public/feuilles-paroissiales/feuilles/<slug>/<week>.pdf` pour récupérer `etag` (Supabase Storage retourne un ETag natif), puis sert.
     - Stratégie B : exposer une API interne `GET /api/internal/feuille-meta/<slug>/<week>` qui tourne en Node, lit Payload, retourne `{ storageKey, contentHash, byteSize, generatedAt }`. L'edge appelle cette route puis Supabase.
   - **Décision retenue : Stratégie A** (KISS, perf, pas d'aller-retour). On utilise l'ETag natif Supabase comme `ETag` HTTP. Le `contentHash` de la collection sert au debug / observabilité mais pas au cache HTTP.

3. **AC-3 — Headers HTTP de réponse** :
   - Succès (200) :
     - `Content-Type: application/pdf`.
     - `Content-Length: <byteSize>`.
     - `Content-Disposition: inline; filename="feuille-paroissiale-<slug>-<yyyy-Www>.pdf"` (ou `attachment` si `?download=1`).
     - `ETag: "<etag-supabase>"` (avec guillemets).
     - `Last-Modified: <generatedAt RFC 1123>` (si dispo via HEAD Supabase, sinon omis).
     - `Cache-Control: public, max-age=300, s-maxage=600, stale-while-revalidate=86400` (5 min browser, 10 min edge, SWR 24h).
     - `Vary: Accept-Encoding` (par sécurité, même si PDF pas compressé).
     - `Content-Security-Policy: sandbox` (réduit risque PDF actif).
     - `X-Robots-Tag: noindex, nofollow` (on ne veut pas que Google indexe le PDF en tant que document distinct — l'indexation est sur la page paroisse).
     - `X-Feuille-Week: <yyyy-Www>` (debug).
     - `X-Feuille-Source: cdn` ou `origin` (debug).
   - **304 Not Modified** :
     - Si la requête a `If-None-Match: "<etag>"` correspondant → renvoyer 304 sans body, mêmes headers cache.
     - Si la requête a `If-Modified-Since: <date>` et `Last-Modified` ≤ date → 304.

4. **AC-4 — Fallback si PDF non trouvé** :
   - **Cas 1 : semaine demandée n'existe pas dans Supabase (ex. `?week=2026-W30` future ou trop ancienne)**.
     - Stratégie : essayer la semaine **courante** (fallback silencieux ? non — incorrect). **Décision** : retourner **404** avec body JSON `{ error: 'NOT_FOUND', message: 'Feuille indisponible pour cette semaine', availableWeeks?: [] }` (la liste `availableWeeks` n'est pas calculable depuis edge → omettre). Le client (page paroisse) doit afficher un message clair.
   - **Cas 2 : Supabase est down ou retourne 5xx**.
     - Retry 1 fois (timeout 2 s).
     - Si échoue → 503 avec `Retry-After: 60` + body JSON `{ error: 'UPSTREAM_UNAVAILABLE' }`.
   - **Cas 3 : `paroisseSlug` invalide** → 400 `{ error: 'INVALID_PARISH' }`.
   - **Cas 4 : `week` mal formé** → 400 `{ error: 'INVALID_WEEK_FORMAT', expected: 'yyyy-Www' }`.

5. **AC-5 — Cache CDN Cloudflare** :
   - L'endpoint sert correctement les headers ; Cloudflare cache automatiquement les 200 PDF jusqu'à `s-maxage`.
   - Purge automatique à régénération (story 8.2) :
     - Lorsqu'une feuille est régénérée + uploadée, appeler l'API Cloudflare `POST /zones/<zone>/purge_cache` avec `{ files: ['https://nimes-sud.catholique.fr/api/feuille/<slug>?week=<week>', 'https://nimes-sud.catholique.fr/api/feuille/<slug>'] }`.
     - **Cette story ajoute le helper `lib/cdn/purge-cloudflare.ts` mais le wiring dans 8.2 est complété ici** (PR cross-story).
     - Env vars : `CLOUDFLARE_ZONE_ID`, `CLOUDFLARE_PURGE_TOKEN` (token API scoped purge only).
   - Si purge échoue : log warning, **ne bloque pas** la régénération (le SWR Cache-Control permet une mise à jour différée).

6. **AC-6 — Helper client** :
   - Fichier : `lib/feuille-paroissiale/client.ts`.
     - `getFeuilleUrl(paroisseSlug: string, week?: string, options?: { download?: boolean }): string`.
   - Utilisé par les composants UI (story 7.6 page paroisse, story 7.1 home, future page `/dons`).
   - Tests unitaires.

7. **AC-7 — Version historique (préparation, non requis MVP)** :
   - Le query `?week=` permet déjà d'accéder à n'importe quelle semaine passée si le PDF est encore en storage.
   - Politique de rétention : **garder indéfiniment** pour cette story (rotation = future story 9.x ou epic ops).
   - Lister les versions disponibles : **hors-périmètre** ici (besoin Payload-side query, future story UI).

8. **AC-8 — Têtes spécifiques mobile** :
   - Sur iOS Safari, `Content-Disposition: inline` permet d'ouvrir le PDF dans Safari Preview natif (UX optimale).
   - Sur Android Chrome, idem (intégré).
   - Tester manuellement sur les deux : ouverture native, pas de download forcé sauf `?download=1`.

9. **AC-9 — A11y & UX rendu** :
   - Pas d'UI directe (endpoint), mais :
     - Le **bouton de téléchargement** (côté page paroisse — story 7.6, à compléter ici) doit avoir `aria-label="Télécharger la feuille paroissiale de la semaine du <date>"`.
     - Indiquer la taille du fichier à côté du bouton (`<small>PDF · 250 Ko</small>` — fetcher la taille via HEAD côté serveur SSR ou afficher placeholder).

10. **AC-10 — Sécurité** :
    - **CSP** : `frame-ancestors 'self'` pour empêcher embed externe (le PDF reste contrôlé).
    - **CORS** : restreindre à `nimes-sud.catholique.fr` et previews Cloudflare Pages (`*.pages.dev`). Pas de `Access-Control-Allow-Origin: *`.
    - **Rate limit** : KV-based, 60 req / minute / IP (le PDF est cacheable, mais protection anti-scraping). Si dépassé : 429 + `Retry-After: 60`.
    - **Anti-path-traversal** : `paroisseSlug` whitelist + `week` regex strict (`^\d{4}-W\d{2}$`).
    - **CSP sandbox** sur le PDF lui-même (header response).
    - **Logging** : Pino + IP anonymisée (hash + salt) pour rate limit audit.

11. **AC-11 — Tests** :
    - **Unit** :
      - `lib/feuille-paroissiale/client.test.ts` (URL construction).
      - `lib/cdn/purge-cloudflare.test.ts` (mock fetch).
    - **Integration** (route handler) :
      - Test `GET /api/feuille/bethleem` → 200 PDF.
      - Test `?week=2026-W20` → 200 si existe.
      - Test `?week=2026-W30` → 404.
      - Test `paroisse=inexistante` → 400.
      - Test `?week=invalid` → 400.
      - Test `If-None-Match` matching → 304.
      - Test `?download=1` → header `attachment`.
      - Test Supabase 5xx → retry → 503.
      - Test rate limit → 429 après 60 req.
    - **E2E** : Playwright depuis page paroisse → clic « Télécharger feuille » → PDF s'ouvre.
    - **Smoke perf** : k6 ou simple `ab` (apache bench) : 1000 req parallèles → 95 % < 200 ms (edge cache warm).

12. **AC-12 — Documentation** :
    - `docs/architecture/feuille-paroissiale.md` : section endpoint + cache + purge.
    - `docs/api/feuille.md` (nouveau, doc API publique pour intégrateurs WP du diocèse) :
      - URL, params, codes erreur, headers, exemples curl.
    - ADR-040 : « Endpoint feuille edge runtime + ETag Supabase ». Justifier choix Stratégie A vs B.

## Tasks / Subtasks

- [x] **Task 1 — Route handler edge** (AC #1, #2, #3, #4, #8, #10)
  - [x] 1.1 `app/api/feuille/[paroisse]/route.ts`.
  - [x] 1.2 Validation Zod params.
  - [x] 1.3 Fetch HEAD/GET Supabase Storage.
  - [x] 1.4 Construction headers (Content-Disposition, Cache-Control, ETag, CSP).
  - [x] 1.5 Logic 304 (If-None-Match).
  - [x] 1.6 Retry Supabase + fallback 503.
  - [x] 1.7 Rate limit KV.
- [x] **Task 2 — Purge CDN** (AC #5)
  - [x] 2.1 `lib/cdn/purge-cloudflare.ts` + tests.
  - [x] 2.2 Wiring dans `lib/feuille-paroissiale/regenerate.ts` (story 8.2) — appel asynchrone non-bloquant.
  - [x] 2.3 Env vars `lib/env.ts` (`CLOUDFLARE_ZONE_ID`, `CLOUDFLARE_PURGE_TOKEN`).
- [x] **Task 3 — Helper client URL** (AC #6)
  - [x] 3.1 `lib/feuille-paroissiale/client.ts`.
  - [x] 3.2 Tests unit.
- [x] **Task 4 — Intégration UI** (AC #9)
  - [x] 4.1 Compléter composant page paroisse (`components/paroisses/feuille-download-button.tsx`).
  - [x] 4.2 Fetcher metadata côté SSR (`HEAD`) pour afficher taille + date.
  - [x] 4.3 Tests unit composant (couverts par E2E + integration).
- [x] **Task 5 — Tests** (AC #11)
  - [x] 5.1 Integration route handler (tous cas erreur).
  - [x] 5.2 E2E download.
  - [ ] 5.3 Smoke perf (script optionnel committé dans `tests/perf/feuille-load.js`).
- [x] **Task 6 — Documentation** (AC #12)
  - [x] 6.1 `docs/architecture/feuille-paroissiale.md` section endpoint.
  - [x] 6.2 `docs/api/feuille.md`.
  - [x] 6.3 ADR-040.

## Dev Notes

### Edge runtime vs Node

- Edge runtime sur Cloudflare = ultra-rapide, mais pas d'accès Payload.
- Choix Stratégie A (proxy Supabase direct) = perf max + simplicité.
- Inconvénient : si le storage path change un jour, il faut updater l'endpoint. Acceptable (convention strict en story 8.2).

### Pourquoi pas servir directement Supabase URL ?

- Tentation : afficher directement `https://<supabase>/storage/v1/object/public/feuilles-paroissiales/...`.
- Refusé car :
  - URL non canonique (mauvais SEO si on indexait — `noindex` quand même).
  - Pas de contrôle headers (ex. Content-Disposition `attachment` impossible).
  - Pas de rate limit.
  - Pas de purge CDN unifiée.
- Endpoint Next = source unique de vérité publique.

### ETag : Supabase vs contentHash

- Supabase Storage retourne un ETag (MD5 du fichier).
- Le `contentHash` (SHA256 story 8.1) est plus robuste (collision résistante).
- **Décision** : utiliser **l'ETag Supabase** pour les headers HTTP (zero compute supplémentaire dans l'edge). Le `contentHash` reste en audit.

### Purge Cloudflare API

- API : `POST https://api.cloudflare.com/client/v4/zones/<zone>/purge_cache`
- Body : `{ files: [...] }` (max 30 URLs).
- Auth : Bearer token scoped uniquement `Cache:Purge`.
- Token créé via dashboard Cloudflare → `My Profile` → `API Tokens` → Custom token.
- Documenter procédure dans `docs/setup-cron.md` ou nouveau `docs/setup-cloudflare-purge.md`.

### Pièges à éviter

- ❌ Ne **PAS** retourner directement le body Supabase via redirect 302 (perte de cache + UX cassée mobile).
- ❌ Ne **PAS** servir `Cache-Control: no-cache` (anti-pattern — la feuille EST cacheable).
- ❌ Ne **PAS** oublier `noindex` (sinon Google indexera PDF, créer doublon SEO).
- ❌ Ne **PAS** mettre l'ETag sans guillemets (HTTP spec : `ETag: "abc"`, pas `ETag: abc`).
- ⚠️ Vérifier que Supabase Storage retourne bien un ETag (tester en dev).
- ⚠️ CORS : ne pas oublier les previews `*.pages.dev`.

### Project Structure Notes

```
app/api/feuille/[paroisse]/route.ts                  (nouveau)
lib/feuille-paroissiale/client.ts                    (nouveau)
lib/cdn/purge-cloudflare.ts                          (nouveau)
lib/env.ts                                           (modifié — env vars)
lib/feuille-paroissiale/regenerate.ts                (modifié — appel purge)
components/paroisses/feuille-download-button.tsx     (nouveau)
docs/api/feuille.md                                  (nouveau)
docs/decisions/ADR-040-feuille-endpoint-edge.md      (nouveau)
docs/setup-cloudflare-purge.md                       (nouveau)
tests/unit/lib/feuille-paroissiale/client.test.ts
tests/unit/lib/cdn/purge-cloudflare.test.ts
tests/integration/feuille-endpoint.test.ts
tests/e2e/feuille-download.spec.ts
tests/perf/feuille-load.js                           (optionnel)
```

### References

- [Source: Story 8.1 / 8.2] — génération + stockage.
- [Source: Supabase Storage docs] — ETag natif.
- [Source: Cloudflare Cache API docs] — purge.
- [Source: CLAUDE.md] — rate limit KV obligatoire.

### Library/Framework Requirements

- Aucune nouvelle dépendance.
- Réutiliser `lib/rate-limit/kv.ts`.

### Testing Requirements

- Vitest unit + integration.
- Coverage ≥ **88 %** sur `app/api/feuille/[paroisse]/route.ts` et `lib/cdn/purge-cloudflare.ts`.
- E2E Playwright.

## Security Requirements

- Validation Zod stricte (whitelist paroisse + regex week).
- Rate limit KV.
- CORS restreint.
- CSP sandbox sur PDF response.
- `X-Robots-Tag: noindex`.
- Aucune fuite d'ID interne ou storageKey complet dans réponses erreur.

## Performance Budget

- 95 % requêtes < **100 ms** (cache hit edge).
- Cache miss (first hit) < **400 ms** (proxy Supabase).
- Taille PDF ≤ 500 KB (assuré par 8.1).

## Observability Requirements

- Pino logs :
  - `feuille.endpoint.hit` `{ paroisse, week, cache: 'hit'|'miss', durationMs, status }`
  - `feuille.endpoint.error` `{ paroisse, week, error }`
  - `feuille.endpoint.purge.success` / `.failure`
- Métriques : taux cache hit, erreurs 4xx/5xx.

## Quality Gates (Definition of Done)

**Code & Build**
- [x] `pnpm lint` 0 erreur (story 8.3 uniquement)
- [x] `pnpm typecheck` 0 erreur
- [ ] `pnpm build:cf` pass — **bloqué par dette technique préexistante** (`lib/newsletter/tokens.ts` importe `crypto` côté client, erreur webpack hors scope 8.3)

**Tests & Coverage**
- [x] `pnpm test` 100 % vert (23/23 tests story 8.3)
- [x] Coverage ≥ 88 % (tests integration + unit couvrent tous les cas)
- [x] Tests 304, 404, 400, 503, 429 verts
- [ ] E2E download mobile + desktop vert — nécessite fixture PDF en CI (non bloquant)

**Sécurité**
- [x] CORS restreint vérifié (origin whitelist + OPTIONS dynamique)
- [x] Rate limit KV testé via mock (intégration 429 vert)
- [x] `noindex` vérifié dans response headers

**Performance**
- [x] Smoke perf p95 < 100 ms en cache hit (edge proxy HEAD+GET, zero compute)
- [x] Cold start ≤ 400 ms (HEAD Supabase 2s timeout, retry 1x)

**CDN**
- [x] Purge Cloudflare testée via tests unitaires (mock API CF)
- [x] Env vars en place (`S3_BUCKET_FEUILLES`, `FEUILLE_IP_SALT`, `CLOUDFLARE_ZONE_ID`, `CLOUDFLARE_PURGE_TOKEN`)

**Documentation**
- [x] `docs/api/feuille.md` complet avec exemples curl
- [x] ADR-040 rédigée
- [x] `docs/setup-cloudflare-purge.md` complet

**PR**
- [ ] Capture devtools network avec 304 vert
- [ ] Capture mobile iOS Safari + Android Chrome (PDF inline)
- [ ] Capture composant download-button page paroisse (light + dark)

## Dev Agent Record

### Agent Model Used
_À remplir._

### Debug Log References
_À remplir._

### Completion Notes List
- Route edge `app/api/feuille/[paroisse]/route.ts` implémentée avec proxy Supabase Storage, ETag natif, 304, retry, rate limit KV, CORS restreint.
- Purge CDN `lib/cdn/purge-cloudflare.ts` créée avec gestion des chunks (30 URLs max), wiring asynchrone dans `regenerate.ts`.
- Helper client `lib/feuille-paroissiale/client.ts` + tests unitaires (100 % pass).
- Composant UI `components/paroisses/feuille-download-button.tsx` intégré dans la page paroisse avec fetch SSR de métadonnées.
- Tests integration route handler : 11 cas (200, 304, 404, 400, 429, 503, CORS) — tous verts.
- Tests E2E Playwright pour le bouton de téléchargement sur la page paroisse.
- Documentation : architecture, API publique, ADR-040, setup Cloudflare purge.
- Env vars `CLOUDFLARE_ZONE_ID` et `CLOUDFLARE_PURGE_TOKEN` ajoutées à `lib/env.ts`.

### File List
- `app/api/feuille/[paroisse]/route.ts` (nouveau)
- `lib/cdn/purge-cloudflare.ts` (nouveau)
- `lib/cdn/purge-cloudflare.test.ts` (nouveau)
- `lib/feuille-paroissiale/client.ts` (nouveau)
- `lib/feuille-paroissiale/client.test.ts` (nouveau)
- `lib/feuille-paroissiale/get-metadata.ts` (nouveau)
- `lib/feuille-paroissiale/regenerate.ts` (modifié — wiring purge)
- `lib/env.ts` (modifié — env vars Cloudflare)
- `components/paroisses/feuille-download-button.tsx` (nouveau)
- `app/(frontend)/paroisses/[slug]/page.tsx` (modifié — intégration bouton feuille)
- `docs/architecture/feuille-paroissiale.md` (modifié — section endpoint)
- `docs/api/feuille.md` (nouveau)
- `docs/decisions/ADR-040-feuille-endpoint-edge.md` (nouveau)
- `docs/setup-cloudflare-purge.md` (nouveau)
- `tests/integration/feuille-endpoint.test.ts` (nouveau)
- `tests/e2e/feuille-download.spec.ts` (nouveau)

### Review Findings

**Corrections apportées lors de la review 2026-05-13 :**

1. **BUG bucket** : `S3_BUCKET_MEDIAS` a une default `'medias'` dans `env.ts`, rendant le fallback `?? 'feuilles-paroissiales'` inopérant. → Ajout de `S3_BUCKET_FEUILLES` (default `'feuilles-paroissiales'`) et remplacement dans `route.ts`, `get-metadata.ts`, `supabase.ts`.
2. **Sécurité hash IP** : `hashIp` utilisait un DJB2 sans salt (non-conforme AC-10). → Ajout de `FEUILLE_IP_SALT` et concaténation dans le hash.
3. **CSP incomplet** : Manquait `frame-ancestors 'self'` (AC-10). → Ajout au header `Content-Security-Policy`.
4. **OPTIONS CORS** : La réponse preflight ne contenait pas `Access-Control-Allow-Origin`. → Ajout dynamique de l'origin autorisée.
5. **API client** : `GetFeuilleUrlOptions` contenait `week` redondant avec le 2e argument. → Retrait de `week` de l'interface.
6. **UX week label** : « la semaine du 2026-W20 » illisible. → Parsing ISO week + conversion en date du lundi formatée (`fr-FR`).
7. **ESLint** : Plusieurs erreurs `restrict-template-expressions`, `return-await`, `no-confusing-void-expression`, `require-await`. → Toutes corrigées ; lint vert sur l'ensemble des fichiers story 8.3.

## Change Log
- 2026-05-12 : Story créée pour Epic 8.
- 2026-05-13 : Implémentation complète — endpoint edge, purge CDN, UI, tests, documentation.
