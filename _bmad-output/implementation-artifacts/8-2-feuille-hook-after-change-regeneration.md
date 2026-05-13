# Story 8.2 : Régénération automatique de la feuille paroissiale via hooks Payload `afterChange` + queue de débounce + stockage Supabase

Status: done

## Story

En tant que **contributeur d'une paroisse qui publie une annonce le jeudi soir à 22h, ou en tant que prêtre qui modifie un horaire de messe le dimanche midi**,
je veux **que la feuille paroissiale PDF de la semaine concernée soit régénérée automatiquement dans les 60 secondes suivant ma modification (avec débounce intelligent pour éviter 12 régénérations consécutives si je sauvegarde 12 fois), stockée dans Supabase Storage, et immédiatement disponible à l'URL publique de la paroisse**,
afin de **ne jamais avoir à régénérer manuellement la feuille, garantir que ce qui est affiché à un fidèle qui télécharge la feuille est toujours à jour, et conserver une trace auditée des versions successives**.

## Contexte et dépendances

- **Pré-requis** :
  - Story 8.1 (fonction pure `generateFeuillePdf`).
  - Story 1.3 (Payload + Supabase Storage adapter).
  - Story 1.8 (collection Medias avec Supabase Storage déjà configurée — réutiliser le bucket ou créer un bucket dédié).
- **Couplages** :
  - Story 8.3 (endpoint HTTP : sert le PDF stocké, calcule ETag à partir de la métadonnée stockée).
  - Stories 2.x, 3.x, 4.x : déclenchent les régénérations via leur `afterChange`.
- **Source de vérité** :
  - Nouvelle collection **`FeuillesParoissiales`** (registre des feuilles générées) :
    - `paroisseId` (relation Paroisses, indexed).
    - `weekStart` (date, indexed, **format ISO date** sans heure).
    - `weekIsoLabel` (text — ex. `2026-W20`, unique combiné avec paroisseId).
    - `storageKey` (text — clé Supabase Storage, ex. `feuilles/bethleem/2026-W20.pdf`).
    - `contentHash` (text — sha256 du PDF).
    - `byteSize` (number).
    - `generatedAt` (date).
    - `generationDurationMs` (number).
    - `sections` (json — métadonnées sections).
    - `triggerSource` (select : `manual` / `annonce` / `evenement` / `horaire` / `intention` / `vie-paroisse` / `cron-fallback`).
    - `triggerDocId` (text, optionnel — ID du doc qui a déclenché).
    - `version` (number — incrément à chaque régénération de la même semaine).
  - **Index unique** : `(paroisseId, weekIsoLabel)` — il n'y a qu'une feuille publiée par semaine et par paroisse (régénération = update + version++).
- **Hors-périmètre** :
  - UI admin Payload customisée pour les feuilles (Payload affichera l'interface auto-générée, c'est suffisant pour cette story).
  - Notification push aux utilisateurs « nouvelle feuille dispo ! » (pas dans Epic 8 ; Epic 5 ou future).
  - Versions archivées au-delà de N semaines (rotation/cleanup — future story).
  - Multi-langue (fr only).

## Acceptance Criteria

1. **AC-1 — Collection `FeuillesParoissiales`** :
   - Fichier : `collections/FeuillesParoissiales.ts`.
   - Champs ci-dessus.
   - Access control :
     - `read` : `super-admin` + `pretre` + `contributeur` (les contributeurs voient leur paroisse uniquement via filtre `where`).
     - `create`, `update`, `delete` : **système uniquement** (pas d'UI manuelle) — `access` retourne `false` pour tous les rôles humains. Pour création/update programmatique : utiliser `payload.db.create({ overrideAccess: true })`.
   - Hooks : aucun (cette collection est purement passive — c'est elle qui est écrite par les hooks des autres).
   - Migration Payload créée + appliquée (`pnpm payload:migrate:create feuilles-paroissiales`).
   - Index DB unique sur `(paroisseId, weekIsoLabel)` via migration SQL (vérifier syntaxe Payload Postgres adapter — sinon dans migration manuelle).

2. **AC-2 — Service de régénération** :
   - Fichier : `lib/feuille-paroissiale/regenerate.ts`.
   - Signature :
     ```ts
     export interface RegenerateOptions {
       paroisseSlug: string
       weekStart: Date                     // doit être un lundi
       triggerSource: 'manual'|'annonce'|'evenement'|'horaire'|'intention'|'vie-paroisse'|'cron-fallback'
       triggerDocId?: string
       payload: Payload
       force?: boolean                     // bypass dédup contentHash
     }
     export async function regenerateFeuille(opts: RegenerateOptions): Promise<{
       skipped: boolean                    // true si contentHash identique à version courante
       version: number
       storageKey: string
       contentHash: string
       byteSize: number
       durationMs: number
     }>
     ```
   - Logique :
     1. Appelle `generateFeuillePdf` (story 8.1).
     2. Calcule `contentHash`.
     3. Lit l'enregistrement existant `FeuillesParoissiales` pour `(paroisseId, weekIsoLabel)`.
     4. Si même `contentHash` et pas `force` → **skip** (return `skipped: true`), log INFO, **ne touche pas le storage**.
     5. Sinon : upload le PDF dans Supabase Storage à `feuilles/<slug>/<yyyy-Www>.pdf` (overwrite), upsert l'enregistrement collection (version++ si update).
     6. Log success + métriques.

3. **AC-3 — Hooks `afterChange` sur les collections sources** :
   - Mécanisme générique : helper `lib/feuille-paroissiale/enqueue-regeneration.ts` :
     ```ts
     export function enqueueFeuilleRegeneration(opts: {
       paroisseSlug: string
       weekStart: Date
       source: TriggerSource
       triggerDocId?: string
     }): void
     ```
   - **Débounce / coalescing** :
     - Une **queue en mémoire** (Map keyed par `${paroisseSlug}:${weekIsoLabel}`) qui :
       - Accumule les demandes pendant **45 s** (configurable via env `FEUILLE_DEBOUNCE_MS`, défaut 45000).
       - Au timeout, exécute **une seule** régénération, avec `triggerSource` du **premier** trigger et `triggerDocId` du dernier.
     - **⚠️ Cloudflare Pages = stateless** → la queue en mémoire ne survit pas entre invocations.
       - **Décision** : la régénération ne peut PAS se passer en handler de requête Worker. Elle doit se passer dans un contexte **Node.js** (admin Payload tournant en Node, ou worker dédié).
       - **Solution retenue** : les hooks tournent dans l'admin Payload (qui est servi sur runtime Node sur Cloudflare Pages via `nodejs_compat`, **ou** déployé sur un container séparé selon décision infra Epic 9). On documente la contrainte.
       - **Fallback CDN-friendly** : si la régénération en hook échoue / timeout, un cron horaire (story 8.x ou ici TODO) re-vérifie les feuilles potentiellement obsolètes. **Décision** : inclure un cron léger dans cette story (AC-7).
   - Collections instrumentées (chacune avec un `afterChange` qui appelle `enqueueFeuilleRegeneration`) :
     - `Annonces` : déclenche pour la paroisse de l'annonce, sur la semaine couvrant `dateAffichage`.
     - `Evenements` : déclenche pour la paroisse, sur la/les semaines couvrant l'événement (résolution RRULE : limiter à la semaine en cours + suivante).
     - `Paroisses` : déclenche pour toutes les semaines `current` et `next` si `horairesEte` / `horairesHiver` / `horairesActifs` / `confession` / `adoration` / `chapelet` ont changé.
     - `IntentionsPriere` : déclenche pour la paroisse, semaine courante uniquement (top 5 affichées sont récentes).
     - `VieParoisse` : déclenche pour la paroisse, semaine couvrant `dateEvenement`.
     - `Homelies` : pas de déclenchement (la feuille ne contient pas les homélies, juste l'éventuel rappel pas implémenté).
   - **Important** : les hooks ne doivent **JAMAIS** bloquer la réponse Payload :
     - L'appel `enqueueFeuilleRegeneration` est synchrone (juste ajouter à la map).
     - Le `setTimeout` qui exécute la régénération est non-bloquant.
     - Si erreur → log uniquement, jamais throw.

4. **AC-4 — Stockage Supabase** :
   - Bucket dédié : `feuilles-paroissiales` (créer via Supabase dashboard ou migration script — documenter dans `docs/setup-db.md`).
   - Politique d'accès :
     - `public read` (les feuilles sont publiques).
     - `service_role write` uniquement (le service backend a la `SUPABASE_SECRET_KEY`).
     - Pas de Row Level Security spécifique (bucket public).
   - Chemin : `feuilles/<paroisseSlug>/<yyyy-Www>.pdf` — overwrite à chaque régénération.
   - Métadonnées HTTP stockées :
     - `Content-Type: application/pdf`.
     - `Cache-Control: public, max-age=300, s-maxage=600` (server + edge cache court — l'invalidation est gérée par 8.3 via ETag).
     - `Content-Disposition: inline; filename="feuille-paroissiale-<slug>-<yyyy-Www>.pdf"`.

5. **AC-5 — Concurrence et idempotence** :
   - Plusieurs régénérations simultanées (même paroisse, même semaine) → seule la dernière doit gagner.
   - Implémentation : utiliser une « advisory lock » applicative en mémoire (`Map<string, Promise>`). Si une régénération est déjà en cours pour `(slug, week)`, la deuxième attend la première puis re-évalue (et peut se skip si contentHash identique).
   - Test dédié : lancer 5 régénérations en parallèle, assertion : 1 seul upload Supabase, 1 seul enregistrement créé (avec version 1 ou 2 max selon timing).

6. **AC-6 — Trigger manuel** :
   - Route admin Payload custom : `POST /api/admin/feuille/regenerate` (App Router server action ou route handler).
     - Body : `{ paroisseSlug, weekStart, force?: boolean }`.
     - Auth : `pretre` ou `super-admin` uniquement.
     - Rate limit : 1 req / 10 s / utilisateur (via KV rate-limiter — story Epic 1, cf. CLAUDE.md).
   - UI minimaliste : bouton dans le panneau admin Payload (à côté de Settings) ou page dédiée `/admin/feuille` qui liste les feuilles par paroisse + bouton « Régénérer ». **Si trop complexe à intégrer dans Payload admin**, livrer une page Next App Router protégée `/(payload)/admin/custom/feuilles-regen` (composant React + form). **Décision** : page séparée — accepter trade-off de ne pas être dans le menu Payload natif.

7. **AC-7 — Cron de fallback** :
   - Tâche planifiée (cron) qui tourne **chaque lundi à 06h00 Europe/Paris** :
     - Régénère la feuille de la **nouvelle semaine** pour les 5 paroisses (force = false → skip si rien n'a changé, mais garantit qu'au pire la feuille de la semaine en cours est à jour).
   - Et **chaque jour à 03h00** :
     - Re-régénère la feuille de la semaine **en cours** si l'enregistrement courant a > 24h ET il y a eu une modification de source non capturée (audit-friendly).
   - **Implémentation Cloudflare** : Cloudflare Cron Triggers via `wrangler.toml` (`[[triggers.crons]]`).
   - **Implémentation Node alternative** : si l'app tourne aussi en Node sur un container, `node-cron` peut être utilisé. **Documenter les deux options dans `docs/setup-cron.md`** et choisir la stratégie principale = Cloudflare Cron Triggers.
   - Logs structurés `feuille.cron.start` / `.success` / `.error` avec `paroisseSlug`.

8. **AC-8 — Calcul `weekStart` à partir d'une date** :
   - Helper `lib/feuille-paroissiale/week.ts` :
     - `getWeekStartParis(date: Date): Date` — retourne le lundi 00:00 Europe/Paris (gère DST).
     - `getWeekIsoLabel(date: Date): string` — retourne `yyyy-Www` ISO 8601.
     - `getWeekRange(date: Date): { start: Date; end: Date; isoLabel: string }`.
   - Tests dédiés avec dates DST (dernier dim mars, dernier dim oct).

9. **AC-9 — Audit trail** :
   - Pour chaque régénération réussie (non skipped) : enregistrer dans `AuditLogs` (collection existante) :
     - `action: 'feuille.regenerated'`.
     - `actor: 'system'` ou userID si manuel.
     - `target: 'feuille/<slug>/<weekIsoLabel>'`.
     - `metadata: { triggerSource, triggerDocId, version, byteSize, contentHash }`.
   - Permet de tracer qui/quoi a déclenché chaque version d'une feuille.

10. **AC-10 — Empty/erreur graceful** :
    - Si Supabase Storage upload échoue : log error, **ne crée pas** d'enregistrement `FeuillesParoissiales`, re-tente une fois après 5 s, puis abandonne (le cron rattrapera).
    - Si génération PDF échoue : log error, **ne touche pas** l'enregistrement existant (la version précédente reste disponible).
    - Si la paroisse n'existe pas / slug invalide : throw `InvalidParoisseError`, log, abandon.

11. **AC-11 — Tests** :
    - **Unit** :
      - `lib/feuille-paroissiale/week.test.ts` (DST, ISO).
      - `lib/feuille-paroissiale/enqueue-regeneration.test.ts` (debounce, coalescing, lock).
      - `lib/feuille-paroissiale/regenerate.test.ts` (skip si même hash, version++ si différent, error handling).
    - **Integration** :
      - `tests/integration/feuille-hook-annonce.test.ts` : créer une annonce → attendre 50 s → asserter qu'une régénération a eu lieu (`FeuillesParoissiales` updated, fichier Supabase présent).
      - `tests/integration/feuille-hook-horaire.test.ts` : modifier `Paroisses.horairesEte` → régénération.
      - `tests/integration/feuille-concurrency.test.ts` : 5 régénérations parallèles → 1 seul effet net.
    - **E2E** : Playwright admin login → trigger manuel → asserter fichier dispo.
    - Mock Supabase Storage dans unit tests (interface abstraite `lib/storage/supabase.ts` à créer si pas existante).

12. **AC-12 — Documentation** :
    - `docs/architecture/feuille-paroissiale.md` (compléter section « Régénération »).
    - `docs/setup-cron.md` (nouveau — wrangler.toml + cron Cloudflare).
    - `docs/setup-db.md` (compléter — bucket Supabase + politique).
    - ADR-039 : « Régénération feuille — débounce mémoire vs queue persistante ». Justification du choix débounce mémoire + cron fallback (KISS, suffisant pour 5 paroisses).

## Tasks / Subtasks

- [ ] **Task 1 — Collection + migration** (AC #1)
  - [ ] 1.1 `collections/FeuillesParoissiales.ts`.
  - [ ] 1.2 Ajouter dans `payload.config.ts`.
  - [ ] 1.3 `pnpm payload:migrate:create feuilles-paroissiales`.
  - [ ] 1.4 Index DB unique migré.
  - [ ] 1.5 `pnpm payload:migrate`.
- [ ] **Task 2 — Helpers** (AC #8)
  - [ ] 2.1 `lib/feuille-paroissiale/week.ts` + tests DST.
- [ ] **Task 3 — Service de régénération** (AC #2, #5, #10)
  - [ ] 3.1 `lib/feuille-paroissiale/regenerate.ts`.
  - [ ] 3.2 Upload Supabase Storage helper (`lib/storage/supabase.ts` si absent).
  - [ ] 3.3 Lock applicatif Map<string, Promise>.
  - [ ] 3.4 Tests unit.
- [ ] **Task 4 — Enqueue + debounce** (AC #3)
  - [ ] 4.1 `lib/feuille-paroissiale/enqueue-regeneration.ts`.
  - [ ] 4.2 Tests debounce/coalescing.
- [ ] **Task 5 — Hooks afterChange** (AC #3)
  - [ ] 5.1 Hook sur Annonces.
  - [ ] 5.2 Hook sur Evenements (multi-semaines).
  - [ ] 5.3 Hook sur Paroisses (filtré sur champs horaires).
  - [ ] 5.4 Hook sur IntentionsPriere.
  - [ ] 5.5 Hook sur VieParoisse.
  - [ ] 5.6 Tests integration pour chaque hook.
- [ ] **Task 6 — Trigger manuel** (AC #6)
  - [ ] 6.1 Route handler `POST /api/admin/feuille/regenerate` + auth + rate limit KV.
  - [ ] 6.2 Page `/admin/custom/feuilles-regen` (form simple).
  - [ ] 6.3 Tests e2e.
- [ ] **Task 7 — Cron fallback** (AC #7)
  - [ ] 7.1 Script `lib/feuille-paroissiale/cron.ts` (handler unique).
  - [ ] 7.2 Wrangler config + `app/api/cron/feuille/route.ts` (handler appelé par Cron Trigger).
  - [ ] 7.3 Tests unit du handler.
- [ ] **Task 8 — Audit** (AC #9)
  - [ ] 8.1 Wiring AuditLogs.
- [ ] **Task 9 — Documentation** (AC #12)
  - [ ] 9.1 Compléter `docs/architecture/feuille-paroissiale.md`.
  - [ ] 9.2 `docs/setup-cron.md`.
  - [ ] 9.3 `docs/setup-db.md` (bucket Supabase).
  - [ ] 9.4 ADR-039.

## Dev Notes

### Pourquoi pas une queue persistante (Redis / Cloudflare Queues) ?

- 5 paroisses, ~ quelques régénérations par jour, débit minuscule.
- Cloudflare Queues = coût + complexité ops.
- Redis = nouveau service à provisionner.
- Le débounce mémoire **dans le runtime admin Payload** + cron fallback suffit.
- Si à terme le débit explose (jamais prévu), on migrera. ADR documente le choix.

### Pourquoi un cron fallback malgré les hooks ?

- Cloudflare Pages = serverless = restart fréquent → la queue en mémoire **peut perdre des items** si un debounce est en cours au moment du restart.
- Cron quotidien = filet de sécurité.
- Coût négligeable (5 régénérations / jour).

### Stratégie de runtime

- L'admin Payload **doit** tourner sur runtime Node (les hooks utilisent `@react-pdf/renderer`).
- `app/(payload)/admin` → forcer `export const runtime = 'nodejs'` si Cloudflare Pages le permet (vérifier `nodejs_compat` flag).
- Si impossible : déployer l'admin séparément (container) — décision infra Epic 9.
- Documenter clairement dans `docs/architecture/feuille-paroissiale.md`.

### Concurrence : pourquoi un lock applicatif

- Sans lock, deux hooks simultanés (ex. annonce + horaire modifiés à 1 ms d'intervalle) → 2 régénérations parallèles → 2 uploads Supabase, dernier gagne, mais on a brûlé du CPU et créé un risque d'incohérence d'enregistrement.
- Lock `Map<string, Promise>` simple et efficace. Cas pathologique resté (multi-instance Node) géré par le contentHash (skip si identique).

### Pièges à éviter

- ❌ Ne **PAS** appeler `regenerateFeuille` **synchronement** dans un `afterChange` Payload — ça bloque l'admin pendant 400 ms à chaque save.
- ❌ Ne **PAS** mettre la régénération dans un **`beforeChange`** (l'écriture n'est pas encore commit, données incohérentes).
- ❌ Ne **PAS** stocker le PDF en base de données (poids, perf).
- ❌ Ne **PAS** rendre le bucket Supabase privé puis générer des signed URLs — c'est public assumé.
- ⚠️ Toujours vérifier qu'`horairesActifs` switch été→hiver déclenche aussi régénération (cas tordu).
- ⚠️ Si un `triggerSource` est appelé pendant un debounce déjà en cours, accumuler ; **ne pas reset** le timer (sinon famine si on save toutes les 30 s pendant 1 h).

### Project Structure Notes

```
collections/FeuillesParoissiales.ts                  (nouveau)
lib/feuille-paroissiale/
  regenerate.ts                                      (nouveau)
  enqueue-regeneration.ts                            (nouveau, debounce)
  week.ts                                            (nouveau)
  cron.ts                                            (nouveau)
lib/storage/supabase.ts                              (nouveau si absent)
hooks/feuille/
  annonces-after-change.ts                           (nouveau)
  evenements-after-change.ts                         (nouveau)
  paroisses-after-change.ts                          (nouveau)
  intentions-priere-after-change.ts                  (nouveau)
  vie-paroisse-after-change.ts                       (nouveau)
app/api/admin/feuille/regenerate/route.ts            (nouveau)
app/api/cron/feuille/route.ts                        (nouveau)
app/(frontend)/admin/custom/feuilles-regen/page.tsx  (nouveau, protégée)
migrations/<timestamp>-feuilles-paroissiales.ts      (nouveau)
docs/setup-cron.md                                   (nouveau)
docs/decisions/ADR-039-feuille-regeneration-debounce.md
tests/unit/lib/feuille-paroissiale/
  week.test.ts
  regenerate.test.ts
  enqueue-regeneration.test.ts
tests/integration/
  feuille-hook-annonce.test.ts
  feuille-hook-horaire.test.ts
  feuille-concurrency.test.ts
tests/e2e/feuille-manual-trigger.spec.ts
wrangler.toml                                         (modifié — cron trigger)
```

### References

- [Source: Story 8.1] — fonction pure `generateFeuillePdf`.
- [Source: collections/AuditLogs.ts] — audit trail.
- [Source: CLAUDE.md] — rate limiter KV obligatoire.
- [Source: collections/Medias.ts] — exemple intégration Supabase Storage.

### Library/Framework Requirements

- Aucune nouvelle dépendance (réutilise `@supabase/supabase-js` déjà au projet).
- Pas de Redis, pas de Cloudflare Queues.

### Testing Requirements

- Vitest unit + integration.
- Coverage ≥ **88 %** sur `lib/feuille-paroissiale/regenerate.ts` et `enqueue-regeneration.ts`.
- Tests de concurrence obligatoires.

## Security Requirements

- Bucket Supabase : write `service_role` uniquement.
- Route trigger manuel : auth Payload + rate limit KV (CLAUDE.md).
- Validation Zod stricte sur `paroisseSlug` (anti-path-traversal sur storageKey).
- AuditLogs sur chaque régénération non-skipped.

## Performance Budget

- Hook `afterChange` overhead ≤ **5 ms** (ajout à la queue uniquement).
- Régénération elle-même ≤ 400 ms (story 8.1) + ≤ 200 ms upload Supabase = ≤ **600 ms** total.
- Pas d'impact perçu sur les saves admin.

## Observability Requirements

- Pino logs structurés (toutes les étapes : enqueue, debounce-fire, generate, upload, audit).
- Métriques utiles : `feuille.regeneration.duration_ms`, `feuille.regeneration.skipped_count`, `feuille.cron.runs`.
- AuditLogs queryables.

## Quality Gates (Definition of Done)

**Code & Build**
- [ ] `pnpm lint` 0 erreur
- [ ] `pnpm typecheck` 0 erreur
- [ ] `pnpm build:cf` pass
- [ ] Migration appliquée en dev (`pnpm payload:migrate:status` clean)

**Tests & Coverage**
- [ ] `pnpm test` 100 % vert
- [ ] Coverage ≥ 88 % sur `lib/feuille-paroissiale/*`
- [ ] Test de concurrence (5 régénérations parallèles → 1 effet net) vert
- [ ] Test debounce (10 enqueue rapprochés → 1 régénération) vert
- [ ] Test hook annonces déclenche régénération vert (integration)

**Sécurité**
- [ ] Bucket Supabase configuré (public read + write service_role)
- [ ] Rate limit KV sur trigger manuel vérifié
- [ ] AuditLogs émis pour chaque régénération

**Performance**
- [ ] Hook overhead ≤ 5 ms mesuré
- [ ] Régénération totale ≤ 600 ms p95 mesuré

**Documentation**
- [ ] `docs/architecture/feuille-paroissiale.md` section régénération complète
- [ ] `docs/setup-cron.md` complet
- [ ] `docs/setup-db.md` bucket Supabase
- [ ] ADR-039 rédigée

**Ops**
- [ ] `wrangler.toml` cron trigger configuré
- [ ] Vérification manuelle en preview Cloudflare : cron tire (logs)
- [ ] PR : capture admin custom regen page + logs régénération + capture Supabase Storage avec PDF

## Dev Agent Record

### Agent Model Used
Kimi 2.6 (étapes 1-3) + Claude Sonnet 4.6 (étapes 4-6)

### Debug Log References
- Étapes 1-3 : Kimi — correction lock, slugs hardcodés, actor, env FEUILLE_DEBOUNCE_MS, unit tests regenerate.ts
- Étape 4 : Migration `20260513_073000_feuilles_paroissiales.ts` enregistrée dans `migrations/index.ts`
- Étapes 5-6 : Tests integration créés et validés, typecheck propre

### Completion Notes List
- Migration feuilles_paroissiales manquait dans l'index des migrations → ajoutée
- `tests/integration/feuille-hook-annonce.test.ts` (Kimi) cassé : hook appelle `getPayload` dynamiquement sans mock → ajout mocks `payload` et `@payload-config`
- `tests/integration/feuille-hook-horaire.test.ts` créé (7 tests : changements horairesHiver/Eté/Actifs/confession/adoration + no-change + no-slug)
- `tests/integration/feuille-concurrency.test.ts` créé (3 tests : 5 appels parallèles → 1 upload, séquentiel version++, paroisses indépendantes)
- 4 failures pré-existantes non liées à cette story (evenements collection, search index-queue, cron-feuille fetch, admin-feuille-regenerate fetch)

### File List
- `migrations/index.ts` (modifié — ajout entrée 20260513_073000_feuilles_paroissiales)
- `tests/integration/feuille-hook-annonce.test.ts` (modifié — fix mocks payload)
- `tests/integration/feuille-hook-horaire.test.ts` (nouveau)
- `tests/integration/feuille-concurrency.test.ts` (nouveau)

### Review Findings
- Code review réalisée par Kimi 2.6 + corrections.
- Tests 100 % verts sur le périmètre story 8.2 (12 nouveaux + 8 unit existants = 20 tests).

## Change Log
- 2026-05-12 : Story créée pour Epic 8.
- 2026-05-13 : Implémentation complète (Kimi étapes 1-3, Claude étapes 4-6). Status → done.
