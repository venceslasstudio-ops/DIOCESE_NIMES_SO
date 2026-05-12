# Story 8.6 : Pull dynamique des campagnes de donations depuis le diocèse (`donnons-gard-catholique.fr` / `nimes-catholique.fr`) — sync respectueuse, cache, dégradation gracieuse

Status: ready-for-dev

## Story

En tant que **paroissien qui ouvre `/dons` et qui veut voir les campagnes en cours réellement publiées par le diocèse (collecte pour les séminaristes, urgence Madagascar, denier de fin d'année, etc.) sans que l'équipe paroissiale ait à dupliquer manuellement chaque campagne dans Payload**,
je veux **que la plateforme aille chercher dynamiquement (1 fois par heure, en arrière-plan) la liste des campagnes actives sur la source officielle (API JSON si disponible, sinon scraping HTML structuré du site diocèse), les normalise, les stocke dans une collection cache, et les affiche fraîches sur la page `/dons` ; et si la source est down, on continue d'afficher la dernière version cachée + un badge discret « Mise à jour il y a X heures »**,
afin de **garder le contenu pertinent sans charge éditoriale, respecter la bande passante du diocèse (pull poli), et garantir qu'une panne externe ne casse jamais la page**.

## Contexte et dépendances

- **Pré-requis** :
  - Story 8.5 (page `/dons` existe, section campagnes prête à recevoir données dynamiques).
  - Story 1.5 (Settings : `dioceseDonationsUrl`).
  - Story 1.3 (DB Supabase pour cache collection).
- **Couplages** :
  - Story 8.5 (consommatrice).
  - Aucune autre.
- **Source de vérité** :
  - Source externe (deux modes — pattern adapter) :
    - **Mode A : API JSON** — si le diocèse expose `donnons-gard-catholique.fr/api/campagnes.json` ou WordPress REST avec custom post type `campagne`. **À vérifier au moment de l'implémentation**.
    - **Mode B : Scraping HTML** — si pas d'API, parser la page liste des campagnes (sélecteurs CSS dédiés, fallback gracieux si la structure change).
  - Cache local : nouvelle collection `CampagnesDonationsCache`.
- **Hors-périmètre** :
  - Pull bi-directionnel (push de stats depuis l'app vers le diocèse — non pertinent).
  - Affichage de progression en temps réel (« X € collectés sur Y € ») si la source ne le fournit pas — uniquement si dispo.
  - Notification push « nouvelle campagne ».
  - Réécriture éditoriale de la campagne (juste relais fidèle).

## Acceptance Criteria

1. **AC-1 — Collection `CampagnesDonationsCache`** :
   - Fichier : `collections/CampagnesDonationsCache.ts`.
   - Champs :
     - `externalId` (text, unique — clé naturelle de la source).
     - `titre` (text).
     - `slug` (text, unique).
     - `resume` (textarea, max 280 char).
     - `imageUrl` (text, optionnel).
     - `urlOfficielle` (text — URL externe vers la campagne).
     - `montantCible` (number, optionnel).
     - `montantCollecte` (number, optionnel).
     - `dateDebut` (date, optionnel).
     - `dateFin` (date, optionnel).
     - `categorie` (select : `denier`/`urgence`/`mission`/`projet`/`autre`).
     - `priorite` (number, défaut 0 — tri).
     - `statut` (select : `active`/`terminee`/`archivee`).
     - `lastFetchedAt` (date).
     - `sourceMode` (select : `api`/`scraping`).
     - `rawSnapshot` (json, optionnel — debug ; à purger après 30 jours via cron).
   - Access control :
     - `read` : public (la page `/dons` lit).
     - `create/update/delete` : système uniquement.
   - Index DB sur `(statut, priorite)` + unique sur `externalId`.
   - Migration Payload créée + appliquée.

2. **AC-2 — Abstraction `CampagnesProvider`** :
   - Fichier : `lib/dons/providers/provider.ts`.
   - Interface :
     ```ts
     export interface CampagneSource {
       externalId: string
       titre: string
       slug: string
       resume: string
       imageUrl?: string
       urlOfficielle: string
       montantCible?: number
       montantCollecte?: number
       dateDebut?: Date
       dateFin?: Date
       categorie: 'denier'|'urgence'|'mission'|'projet'|'autre'
       priorite: number
     }
     export interface CampagnesProvider {
       readonly name: 'api'|'scraping'|'noop'
       fetchActiveCampagnes(): Promise<CampagneSource[]>
       healthCheck(): Promise<{ ok: boolean; latencyMs: number }>
     }
     ```
   - Implémentations :
     - `lib/dons/providers/api-provider.ts` : appelle endpoint JSON (URL configurée via env `DIOCESE_CAMPAGNES_API_URL`).
     - `lib/dons/providers/scraping-provider.ts` : utilise `cheerio` ou `linkedom` pour parser HTML.
     - `lib/dons/providers/noop-provider.ts` : retourne `[]`, utilisé si aucune source configurée.
   - Factory `lib/dons/providers/get-provider.ts` (sélection selon env + Settings).

3. **AC-3 — Service de sync** :
   - Fichier : `lib/dons/sync-campagnes.ts`.
   - Signature :
     ```ts
     export async function syncCampagnes(opts: { payload: Payload; reason: 'cron'|'manual' }): Promise<{
       fetched: number
       created: number
       updated: number
       deactivated: number          // marquées 'terminee' car absentes de la source
       errors: number
       durationMs: number
       sourceMode: 'api'|'scraping'|'noop'
     }>
     ```
   - Logique :
     1. `provider.fetchActiveCampagnes()` (timeout 15 s).
     2. Diff avec contenu actuel cache :
        - Présent dans source + cache → update (si données changées).
        - Présent dans source, absent du cache → create.
        - Présent dans cache, absent de source → marquer `statut = 'terminee'` (ne pas hard-delete, conserver historique).
     3. Update `lastFetchedAt`.
     4. Insère dans `AuditLogs` (`donations.campagnes.synced`).
   - Tolérance erreur :
     - Si source down → log warning, retourne `errors > 0`, **ne touche pas** le cache (les données existantes restent affichées).
     - Si parsing partiel (3 sur 10 campagnes mal formées) → import les 7 valides, log les 3 erreurs.

4. **AC-4 — Cron de pull** :
   - `app/api/cron/campagnes-sync/route.ts`.
   - Cron trigger Cloudflare : **toutes les heures à HH:13** (offset volontaire pour ne pas saturer la source à HH:00).
   - Header `Authorization: Bearer <CRON_SECRET>` requis (anti-déclenchement non autorisé).
   - Appelle `syncCampagnes({ reason: 'cron' })`.
   - Logs structurés.

5. **AC-5 — Trigger manuel** :
   - Route admin `POST /api/admin/campagnes/sync` :
     - Auth : `pretre`/`super-admin`.
     - Rate limit KV : 1 req / 10 min / utilisateur.
   - Bouton dans page admin custom `/admin/custom/campagnes` :
     - Liste campagnes en cache + statut + lastFetchedAt.
     - Bouton « Resynchroniser maintenant » → POST + toast résultat.
     - Bouton « Forcer désactivation d'une campagne » (override manuel).

6. **AC-6 — Provider scraping : robustesse** :
   - Si Mode B (scraping) est actif :
     - Sélecteurs CSS définis dans constants dédiées (`lib/dons/providers/scraping-selectors.ts`) — faciles à updater si le diocèse change la mise en page.
     - User-Agent personnalisé : `Mozilla/5.0 (compatible; ParoissesNimesSudBot/1.0; +https://nimes-sud.catholique.fr/about-bot)` — éthique, identifiable.
     - Respect `robots.txt` : check au boot, log warning si bloqué (mais ne crash pas — continue de tenter, c'est notre choix éthique).
     - Backoff si 429 / 503 (exponentiel : 1 h, 2 h, 4 h).
     - **Test resilience** : fixture HTML « ancien format » + « nouveau format » + « cassé » dans `tests/fixtures/diocese/`.

7. **AC-7 — Provider API : robustesse** :
   - Validation Zod stricte de chaque entrée source (rejet si champ requis manquant).
   - Timeout 15 s.
   - Retry 1× avec backoff 2 s.
   - Si la source change de schema → erreur de validation log warning, skip l'entrée (ne crash pas la sync entière).

8. **AC-8 — Page `/dons` : intégration cache** :
   - La section « Missions paroissiales » de la story 8.5 est **étendue** :
     - Ajout d'une section « Campagnes diocésaines en cours » au-dessus.
     - Fetch SSR depuis `CampagnesDonationsCache` : statut `active`, tri par `priorite desc, dateDebut desc`, limit 6.
     - Empty state : si rien → section omise (pas de placeholder).
   - Badge discret « Mis à jour il y a X » au pied de la section (calculé à partir de `MAX(lastFetchedAt)` parmi les campagnes affichées).
   - Composant : `components/dons/campagnes-diocese-grid.tsx`.

9. **AC-9 — Dégradation gracieuse** :
   - Si **toutes** les campagnes en cache ont `lastFetchedAt` > 24 h : afficher tout de même + badge orange « Dernière mise à jour il y a plus de 24 h ».
   - Si source down depuis > 48 h : envoyer alerte log error niveau (`logger.error`) qui pourra remonter à Sentry (Epic 9).
   - Page `/dons` ne lance **jamais** d'erreur si campagnes vides ou indisponibles.

10. **AC-10 — Sécurité & éthique** :
    - **User-Agent identifiable** (cf. AC-6) — bonne pratique scraper.
    - **Aucun bypass** robots.txt si explicite (mais on log uniquement, on décide cas par cas).
    - **Sanitization** des champs reçus (titre, résumé) : strip HTML, escape XSS (les données viennent d'une source tierce, defense-in-depth).
    - **Whitelist domaines images** : `urlOfficielle` et `imageUrl` doivent être HTTPS, domaines ∈ whitelist (`*.catholique.fr`, `donnons-gard-catholique.fr`).
    - **No PII** : aucune donnée perso ne doit être transitée (les campagnes sont publiques).
    - **Audit log** sur chaque sync.

11. **AC-11 — Tests** :
    - **Unit** :
      - `lib/dons/providers/api-provider.test.ts` (mock fetch, success/4xx/5xx/timeout, validation Zod).
      - `lib/dons/providers/scraping-provider.test.ts` (fixtures HTML, sélecteurs robustes, schema changes).
      - `lib/dons/providers/noop-provider.test.ts`.
      - `lib/dons/sync-campagnes.test.ts` (diff create/update/deactivate, dégradation source down).
      - `components/dons/campagnes-diocese-grid.test.tsx`.
    - **Integration** :
      - `tests/integration/campagnes-sync-cron.test.ts` : cron handler → sync → cache populé.
      - `tests/integration/campagnes-page-degraded.test.ts` : source down → page sert cache + badge.
    - **E2E** : Playwright `/dons` avec cache pré-rempli → section campagnes visible.
    - **Fixtures** : `tests/fixtures/diocese/api-success.json`, `scraping-html-v1.html`, `scraping-html-v2-changed.html`, `scraping-html-broken.html`.

12. **AC-12 — Documentation** :
    - `docs/architecture/donations-campagnes-sync.md` :
      - Architecture provider abstraction.
      - Mode API vs scraping.
      - Procédure de mise à jour sélecteurs CSS.
      - Politique de bande passante (1 req/h, respect robots.txt).
      - Comment ajouter un nouveau provider (ex. plateforme externe Iraiser).
    - `docs/ops/campagnes-runbook.md` :
      - Que faire si la sync échoue 48 h ? (check source, sélecteurs, env vars).
      - Comment ajouter manuellement une campagne d'urgence.
    - ADR-044 : « Pull dynamique campagnes : provider abstraction + cache local ».

## Tasks / Subtasks

- [ ] **Task 1 — Collection cache** (AC #1)
  - [ ] 1.1 `collections/CampagnesDonationsCache.ts`.
  - [ ] 1.2 Migration.
- [ ] **Task 2 — Provider abstraction** (AC #2, #6, #7)
  - [ ] 2.1 Interface + types.
  - [ ] 2.2 API provider + tests.
  - [ ] 2.3 Scraping provider + sélecteurs + tests fixtures.
  - [ ] 2.4 Noop provider + tests.
  - [ ] 2.5 Factory selon env.
  - [ ] 2.6 Validation Zod source.
- [ ] **Task 3 — Service sync** (AC #3, #9)
  - [ ] 3.1 `lib/dons/sync-campagnes.ts` (diff create/update/deactivate).
  - [ ] 3.2 Tests.
- [ ] **Task 4 — Cron + manual trigger** (AC #4, #5)
  - [ ] 4.1 Route cron handler + secret.
  - [ ] 4.2 Wrangler trigger HH:13.
  - [ ] 4.3 Route admin manual sync + rate limit KV.
  - [ ] 4.4 Page admin `/admin/custom/campagnes`.
- [ ] **Task 5 — UI page /dons** (AC #8)
  - [ ] 5.1 `components/dons/campagnes-diocese-grid.tsx`.
  - [ ] 5.2 Intégration dans `app/(frontend)/dons/page.tsx`.
  - [ ] 5.3 Badge fraîcheur.
- [ ] **Task 6 — Sécurité** (AC #10)
  - [ ] 6.1 Sanitization titres/résumés.
  - [ ] 6.2 Whitelist domaines URLs/images.
  - [ ] 6.3 User-Agent custom.
  - [ ] 6.4 AuditLog.
- [ ] **Task 7 — Tests** (AC #11)
  - [ ] 7.1 Unit complets.
  - [ ] 7.2 Integration cron + page dégradée.
  - [ ] 7.3 E2E.
- [ ] **Task 8 — Documentation** (AC #12)
  - [ ] 8.1 `docs/architecture/donations-campagnes-sync.md`.
  - [ ] 8.2 `docs/ops/campagnes-runbook.md`.
  - [ ] 8.3 ADR-044.

## Dev Notes

### Mode A vs Mode B : décision au moment de l'impl

- Inspecter `donnons-gard-catholique.fr` :
  - Cherche endpoint `/wp-json/wp/v2/campagne` ou `/api/...`.
  - Si oui → Mode A.
  - Sinon → Mode B (scraping HTML structuré).
- Si **les deux** sont indisponibles → noop provider, section omise sur /dons.

### Bande passante & politesse

- 1 req/h = 24 req/jour = négligeable.
- User-Agent identifiable + URL contact bot.
- Si le diocèse demande l'arrêt → toggle env `DIOCESE_CAMPAGNES_PROVIDER_MODE=noop`.

### Scraping : pourquoi pas Puppeteer ?

- HTML statique probablement suffisant (WordPress côté diocèse).
- `cheerio` ou `linkedom` = light, edge-compatible.
- Puppeteer = trop lourd, justifié seulement pour JS-only SPA (pas le cas).

### Sanitization & XSS

- Les données viennent de tiers → defense-in-depth.
- Strip tous HTML tags dans titre/résumé via `sanitize-html` (story 8.4 dependency).
- Si `imageUrl` pointe vers domaine non whitelisté → ignorer (champ optionnel).

### Pièges à éviter

- ❌ Ne **PAS** hard-delete les campagnes absentes de la source (perd l'historique). Marker `terminee`.
- ❌ Ne **PAS** scrap sans User-Agent identifiable.
- ❌ Ne **PAS** boucle infinie si parsing échoue.
- ❌ Ne **PAS** stocker `rawSnapshot` indéfiniment (cron de purge 30 j).
- ⚠️ Si plateforme externe diocèse change de domaine → updater whitelist URL.

### Project Structure Notes

```
collections/CampagnesDonationsCache.ts                (nouveau)
lib/dons/
  sync-campagnes.ts                                   (nouveau)
  providers/
    provider.ts                                       (interface)
    api-provider.ts
    scraping-provider.ts
    noop-provider.ts
    scraping-selectors.ts
    get-provider.ts
components/dons/campagnes-diocese-grid.tsx            (nouveau)
app/(frontend)/dons/page.tsx                          (modifié — intègre section)
app/(frontend)/admin/custom/campagnes/page.tsx        (nouveau)
app/api/cron/campagnes-sync/route.ts                  (nouveau)
app/api/admin/campagnes/sync/route.ts                 (nouveau)
docs/architecture/donations-campagnes-sync.md
docs/ops/campagnes-runbook.md
docs/decisions/ADR-044-campagnes-pull-dynamique.md
tests/fixtures/diocese/
  api-success.json
  api-empty.json
  scraping-html-v1.html
  scraping-html-v2-changed.html
  scraping-html-broken.html
tests/unit/lib/dons/sync-campagnes.test.ts
tests/unit/lib/dons/providers/*.test.ts
tests/unit/components/dons/campagnes-diocese-grid.test.tsx
tests/integration/campagnes-sync-cron.test.ts
tests/integration/campagnes-page-degraded.test.ts
tests/e2e/dons-campagnes.spec.ts
wrangler.toml                                          (modifié — cron HH:13)
```

### References

- [Source: Story 8.5] — page /dons consommatrice.
- [Source: CLAUDE.md] — rate limit KV.
- [Source: Story 8.4] — pattern provider abstraction WP.

### Library/Framework Requirements

- `cheerio` ou `linkedom` (nouveau, choix selon edge compat — `linkedom` plus moderne et edge-friendly).
- `sanitize-html` (déjà ajouté en 8.4).

### Testing Requirements

- Vitest unit + integration.
- Fixtures HTML diverses.
- Coverage ≥ **88 %** sur `lib/dons/providers/*` et `sync-campagnes.ts`.

## Security Requirements

- Sanitization titres/résumés (HTML strip).
- Whitelist domaines URLs/images.
- Cron secret token.
- Rate limit manual trigger.
- User-Agent identifiable.
- AuditLogs.

## Performance Budget

- Sync ≤ **8 s** p95 (réseau + parsing).
- Page /dons SSR cache hit ≤ 1.5 s LCP (story 8.5 budget conservé).
- Cron : 1 req/h source externe.

## Observability Requirements

- Pino : `campagnes.sync.start/success/error`.
- Métriques : nb actives, fraîcheur min/max.
- AuditLogs.

## Quality Gates (Definition of Done)

**Code & Build**
- [ ] `pnpm lint` 0 erreur
- [ ] `pnpm typecheck` 0 erreur
- [ ] `pnpm build:cf` pass
- [ ] Migration propre

**Tests & Coverage**
- [ ] `pnpm test` 100 % vert
- [ ] Coverage ≥ 88 %
- [ ] Tous fixtures HTML couverts (v1, v2-changed, broken)
- [ ] Test diff create/update/deactivate vert
- [ ] Test dégradation source down vert

**Sécurité**
- [ ] User-Agent custom
- [ ] Sanitization vérifiée
- [ ] Whitelist domaines testée
- [ ] Cron secret en place

**Ops**
- [ ] Wrangler cron HH:13 configuré
- [ ] Env vars (`DIOCESE_CAMPAGNES_API_URL` / scraping URL, `CRON_SECRET`) listées
- [ ] Mode initial : noop ou actif selon disponibilité source

**Documentation**
- [ ] Architecture + runbook complets
- [ ] ADR-044

**PR**
- [ ] Capture admin custom campagnes
- [ ] Capture /dons avec section campagnes peuplée
- [ ] Capture /dons avec badge « mis à jour il y a > 24h »
- [ ] Capture /dons sans campagnes (section omise)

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
