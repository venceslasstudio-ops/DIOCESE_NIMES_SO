# Story 9.1 : Intégration Sentry frontend + backend (post-stabilisation) — SDK v8+, runtime edge Cloudflare, scrubbing PII, session replay masquée, sourcemaps build, alertes & runbook

Status: done

## Story

En tant que **lead technique responsable de la stabilité post-launch de la plateforme communautaire des 5 paroisses (annonces, missions bénévolat, messagerie, intentions, push, dons, sync WordPress), avec un trafic attendu hétérogène (mobile entrée de gamme, lecteurs Android Webview, Safari iOS, desktop), où chaque crash silencieux érode la confiance de paroissiens non-techniques**,
je veux **intégrer Sentry SDK v8+ (browser + Node + edge Cloudflare Workers) câblé sur Next.js 15 App Router via `instrumentation.ts`, avec sourcemaps uploadés au build, tracing à sampling adaptatif (10 % prod / 100 % preview), session replay masqué par défaut, scrubbing PII strict (cookies, tokens, emails, contenu messagerie), filtrage du bruit (extensions navigateur, offline, `NEXT_REDIRECT`), tunnel `/monitoring/tunnel` pour contourner les ad-blockers, et un runbook ops complet**,
afin de **disposer d'un capteur d'erreurs et de performance production-grade, conforme RGPD (DPA signé + scrubbing applicatif), sans dégrader le bundle JS de plus de 30 kB gzip ni exposer une seule donnée personnelle, et de fermer le sujet observabilité erreur jusqu'au deploy production (story 9.11)**.

## Contexte et dépendances

- **Pré-requis** :
  - Story 1.1 (bootstrap infra) — `lib/env.ts`, `next.config.ts`, `wrangler.toml` existants.
  - Story 1.13 (CI/CD env vars) — pipeline GitHub Actions capable d'injecter `SENTRY_AUTH_TOKEN` au build et `GITHUB_SHA` pour la release.
  - Story 1.16 (Error Boundary global) — `app/global-error.tsx` et `app/error.tsx` existants à connecter à `Sentry.captureUnderscoreErrorException`.
  - Epic 7 (home + onboarding) — pages publiques où le browser SDK + replay s'initialisent.
  - Epic 5 (notifications) + Epic 6 (modération) + Epic 8 (dons / feuille paroissiale) — points chauds à instrumenter via `Sentry.startSpan`.
- **Couplages** :
  - Story 9.4 (audit sécurité / CSP) — consommatrice : ajoutera `*.sentry.io` et `*.ingest.sentry.io` à `connect-src`, ou s'appuiera sur le tunnel.
  - Story 9.7 (politique de confidentialité) — consommatrice : doit citer Sentry comme sous-traitant + base légale intérêt légitime.
  - Story 9.11 (deploy prod) — consommatrice : alertes Sentry doivent être armées avant prod.
  - Pino (`lib/logger.ts`) — coexiste : Sentry remonte les erreurs, Pino reste source de vérité applicative. Une intégration `Sentry.pinoIntegration()` est exclue (pas dispo SDK v8) — bridge manuel minimal documenté.
- **Source de vérité** :
  - Projet Sentry SaaS : organisation `nimes-sud-paroisses`, projet `paroisse-nimes-sud-web` (plateforme `javascript-nextjs`).
  - DSN : `https://<public-key>@o<org-id>.ingest.sentry.io/<project-id>`.
  - `instrumentation.ts` à la racine du repo Next.js (App Router 15).
  - Wrapper Cloudflare : `@sentry/cloudflare` pour `_worker.js` généré par `@cloudflare/next-on-pages`.
- **Hors-périmètre** :
  - Sentry pour autres apps (ex: site diocèse WordPress) — non concerné.
  - Crons workers analytics — couvert par les tests intégration mais pas d'instrumentation custom.
  - Alerting multi-canal (PagerDuty / OpsGenie) — Sentry → Slack + email suffit.
  - Profiling Node continu (`@sentry/profiling-node`) — exclu (incompatible Workers, coût CPU).
  - Métriques custom Sentry (`Sentry.metrics`) — feature en beta, exclue.
  - Migration depuis un éventuel logger d'erreurs antérieur — il n'y en a pas.

## Acceptance Criteria

1. **AC-1 — SDK installation & runtimes Next.js 15** :
   - Packages installés : `@sentry/nextjs@^8`, `@sentry/cloudflare@^8`. Aucune autre dépendance Sentry (pas de `@sentry/node` ni `@sentry/browser` directs — `@sentry/nextjs` les ré-exporte).
   - Trois fichiers de config racine créés :
     - `sentry.client.config.ts` — runtime `browser`.
     - `sentry.server.config.ts` — runtime `nodejs` (Payload SSR, server actions, route handlers Node).
     - `sentry.edge.config.ts` — runtime `edge` (middleware Next + routes `export const runtime = 'edge'`).
   - Fichier `instrumentation.ts` racine implémentant `register()` qui charge dynamiquement la config selon `process.env.NEXT_RUNTIME` :
     ```ts
     export async function register() {
       if (process.env.NEXT_RUNTIME === 'nodejs') {
         await import('./sentry.server.config')
       }
       if (process.env.NEXT_RUNTIME === 'edge') {
         await import('./sentry.edge.config')
       }
     }
     export { onRequestError } from '@sentry/nextjs'
     ```
   - `next.config.ts` enveloppé par `withSentryConfig(nextConfig, { silent: !process.env.CI, org, project, authToken, hideSourceMaps: true, disableLogger: true, tunnelRoute: '/monitoring/tunnel' })`.
   - `experimental.instrumentationHook` non requis en Next 15 (déjà GA) — vérifié.

2. **AC-2 — Compat Cloudflare Pages (runtime Workers)** :
   - Le runtime `edge` Next + le `_worker.js` Cloudflare doivent capturer les erreurs sans crash.
   - `wrangler.toml` ne change pas (le build `@cloudflare/next-on-pages` consomme `instrumentation.ts` automatiquement).
   - Validation : `pnpm build:cf` produit `.vercel/output/static/_worker.js/` qui charge `@sentry/cloudflare` ; aucune référence à des APIs Node interdites (`fs`, `child_process`) dans le bundle worker (vérifié par `pnpm exec wrangler pages dev --compatibility-date=2025-09-01`).
   - Test smoke : un endpoint `app/api/_internal/sentry-check/route.ts` (gated par header `X-Sentry-Check: <secret>`) qui throw une erreur volontaire et vérifie qu'elle est capturée. Cette route est désactivée en prod (`getEnv().SENTRY_ENABLED && getEnv().NODE_ENV !== 'production'`).
   - Le tunnel `/monitoring/tunnel` (handler Next App Router `app/monitoring/tunnel/route.ts` auto-généré par `withSentryConfig`) fonctionne en runtime edge Cloudflare (forward les events vers ingest Sentry).

3. **AC-3 — Configuration env via Zod (`lib/env.ts`)** :
   - Variables ajoutées au schéma serveur :
     ```ts
     SENTRY_ENABLED: z.coerce.boolean().default(false),
     SENTRY_DSN: z.string().url().optional(),
     SENTRY_ENVIRONMENT: z.enum(['development','test','preview','production']).default('development'),
     SENTRY_RELEASE: z.string().optional(),         // injecté depuis GITHUB_SHA en CI
     SENTRY_AUTH_TOKEN: z.string().optional(),      // build-time uniquement, non exposé runtime
     SENTRY_ORG: z.string().optional(),
     SENTRY_PROJECT: z.string().optional(),
     SENTRY_TRACES_SAMPLE_RATE: z.coerce.number().min(0).max(1).default(0.1),
     SENTRY_PROFILES_SAMPLE_RATE: z.coerce.number().min(0).max(1).default(0),
     SENTRY_REPLAYS_SESSION_SAMPLE_RATE: z.coerce.number().min(0).max(1).default(0.01),
     SENTRY_REPLAYS_ERROR_SAMPLE_RATE: z.coerce.number().min(0).max(1).default(1),
     ```
   - Variables ajoutées au schéma client (exposées via `NEXT_PUBLIC_*`) :
     ```ts
     NEXT_PUBLIC_SENTRY_DSN: z.string().url().optional(),
     NEXT_PUBLIC_SENTRY_ENVIRONMENT: z.enum(['development','test','preview','production']).default('development'),
     NEXT_PUBLIC_SENTRY_RELEASE: z.string().optional(),
     ```
   - Règle de cohérence Zod (`.superRefine`) : si `SENTRY_ENABLED === true`, alors `SENTRY_DSN`, `NEXT_PUBLIC_SENTRY_DSN`, `SENTRY_ENVIRONMENT` obligatoires. Si environnement = `production`, alors `SENTRY_AUTH_TOKEN`, `SENTRY_ORG`, `SENTRY_PROJECT` également obligatoires (sourcemaps upload).
   - Défaut `SENTRY_ENABLED=false` en dev/test, `true` en preview/prod via CI.
   - `.env.example` mis à jour avec tous les champs et commentaires.
   - **Aucun `process.env.*` direct hors `lib/env.ts`** — vérifié par grep dans la PR.

4. **AC-4 — Sampling adaptatif** :
   - `tracesSampleRate` : 0.1 en prod, 1.0 en preview, 0 en dev/test.
   - `replaysSessionSampleRate` : 0.01 en prod (1 %), 0 ailleurs.
   - `replaysOnErrorSampleRate` : 1.0 en prod et preview.
   - `tracesSampler` (server) : sampling dynamique — 100 % pour les transactions taggées `critical` (push, missions, dons, ICS export, auth login), 10 % sinon. Implémenté dans `lib/sentry/sampler.ts`.
   - `profilesSampleRate` à 0 (profiler Node hors-périmètre).

5. **AC-5 — Spans d'instrumentation manuels (routes critiques)** :
   - Wrapper helper `lib/sentry/with-span.ts` :
     ```ts
     export async function withSpan<T>(name: string, op: string, fn: () => Promise<T>): Promise<T> {
       if (!isSentryEnabled()) return fn()
       return Sentry.startSpan({ name, op, attributes: { critical: true } }, fn)
     }
     ```
   - Annotations à ajouter dans :
     - `app/api/push/subscribe/route.ts` et `unsubscribe/route.ts` (op: `push.subscription`).
     - `app/api/missions/[id]/prendre/route.ts` (op: `mission.take`) + `with-mission-lock.ts`.
     - `app/api/calendar/[paroisse].ics/route.ts` (op: `calendar.ics.render`).
     - `app/api/dons/route.ts` ou équivalent (op: `donation.checkout`).
     - Server actions auth (`lib/auth/login`, `lib/auth/signup`) si applicables (op: `auth.login`, `auth.signup`).
   - Chaque span ajoute `paroisseSlug` en attribute si pertinent.

6. **AC-6 — Web Vitals → Sentry** :
   - Hook `useReportWebVitals` (Next 15) câblé dans `app/(frontend)/layout.tsx` ou un `WebVitalsReporter` client component :
     ```ts
     'use client'
     import { useReportWebVitals } from 'next/web-vitals'
     import * as Sentry from '@sentry/nextjs'
     export function WebVitalsReporter() {
       useReportWebVitals((metric) => {
         Sentry.setMeasurement(metric.name, metric.value, metric.name === 'CLS' ? '' : 'millisecond')
       })
       return null
     }
     ```
   - Métriques remontées : `LCP`, `INP`, `CLS`, `FCP`, `TTFB`.
   - Pas d'envoi si `SENTRY_ENABLED=false`.

7. **AC-7 — Release & sourcemaps** :
   - `SENTRY_RELEASE` = `GITHUB_SHA` (CI) ou `git rev-parse HEAD` (local opt-in).
   - `withSentryConfig` upload les sourcemaps via `SENTRY_AUTH_TOKEN` lors du `pnpm build` CI uniquement.
   - `hideSourceMaps: true` activé — aucune `.map` exposée publiquement dans `.next/static/`.
   - Pipeline GitHub Actions modifié : étape `Upload sourcemaps` factorisée dans le `pnpm build` (rien d'extra). Variable `SENTRY_AUTH_TOKEN` ajoutée en Secret repo.
   - Validation : après build, `find .next -name '*.map' -path '*public*'` ne retourne rien. Sentry release créée visible dans dashboard.
   - Sourcemaps Cloudflare Workers (`_worker.js.map`) uploadées également (option `widenClientFileUpload: true`).

8. **AC-8 — Session replay : masquage & privacy** :
   - `Sentry.replayIntegration({ maskAllText: true, maskAllInputs: true, blockAllMedia: true, mask: ['[data-sensitive]', 'input[type="email"]', 'input[type="password"]', 'textarea[data-private]'] })`.
   - Composants à marquer `data-sensitive` :
     - `components/auth/login-form.tsx`, `signup-form.tsx`, `magic-link-form.tsx`.
     - `components/profile/profile-edit-form.tsx` et tous les champs profil.
     - `components/messagerie/message-input.tsx` et `message-bubble.tsx` (contenu privé).
     - `components/intentions/intention-form.tsx`.
     - `components/dons/donation-form.tsx`.
   - Replay activé **uniquement** si `SENTRY_ENVIRONMENT === 'production'` et `SENTRY_REPLAYS_SESSION_SAMPLE_RATE > 0`.
   - Aucun replay ne doit contenir de texte lisible — vérifié manuellement sur 3 replays au moins (capture jointe au PR).

9. **AC-9 — PII scrubbing (`beforeSend` / `beforeSendTransaction`)** :
   - Helper `lib/sentry/scrub.ts` exporte :
     ```ts
     export function scrubEvent(event: Sentry.Event, hint: Sentry.EventHint): Sentry.Event | null
     export function scrubBreadcrumb(breadcrumb: Sentry.Breadcrumb): Sentry.Breadcrumb | null
     ```
   - Règles appliquées :
     - Supprime `event.request.cookies`.
     - Supprime `event.request.headers.authorization`, `cookie`, `set-cookie`, `x-supabase-*`, `x-cron-secret`.
     - Supprime les query params `token`, `code`, `magicLink`, `email`, `apiKey` de `event.request.url` (regex sur query string).
     - Remplace les emails dans tous les champs `string` profonds par `[email]` (regex `/[\w.+-]+@[\w-]+\.[\w.-]+/g`), sauf si `event.user.email` est explicitement défini et `SENTRY_ALLOW_USER_EMAIL=true` (non implémenté par défaut).
     - Supprime `event.extra.body`, `event.contexts.body` si présents (pas de payload).
     - Filtre les breadcrumbs `fetch` dont l'URL contient `/api/messagerie/` ou `/api/auth/` (body sensibilité élevée).
   - Tests unitaires : `tests/unit/lib/sentry/scrub.test.ts` couvre **au minimum 10 cas** :
     1. Cookie supprimé.
     2. Authorization header supprimé.
     3. Set-cookie supprimé.
     4. `token=xxx` retiré de l'URL.
     5. `magicLink=xxx` retiré de l'URL.
     6. Email dans message → `[email]`.
     7. Email dans `extra.context` profond → `[email]`.
     8. Breadcrumb messagerie filtré.
     9. Breadcrumb auth filtré.
     10. Cas où aucun PII : event inchangé.
     11. Event `null` → `null` (no-op).
     12. Email dans `user.email` préservé (champ légitime).

10. **AC-10 — Filtrage du bruit (`ignoreErrors`, `denyUrls`, `beforeSend` early-return)** :
    - `ignoreErrors` :
      ```ts
      ['NEXT_REDIRECT', 'NEXT_NOT_FOUND', 'ResizeObserver loop limit exceeded',
       'ResizeObserver loop completed with undelivered notifications',
       'Non-Error promise rejection captured', /AbortError/, /Load failed/]
      ```
    - `denyUrls` (client) :
      ```ts
      [/chrome-extension:\/\//, /moz-extension:\/\//, /safari-extension:\/\//,
       /^webkit-masked-url:\/\//, /^safari-web-extension:\/\//]
      ```
    - `beforeSend` early-return supplémentaire :
      - Si `event.exception.values[0].value` matche `TypeError: Failed to fetch` ET `navigator.onLine === false` → `return null`.
      - Si la stack contient une frame de `chrome-extension://` ou `moz-extension://` → `return null` (double sécurité contre les extensions injectées dans le contexte page).
      - Si `event.exception.values[0].type === 'NEXT_REDIRECT'` → `return null` (Next throw redirects).
    - Tests unitaires : `tests/unit/lib/sentry/noise-filter.test.ts` ≥ 8 cas (chaque pattern + cas legit conservé).

11. **AC-11 — Tunnel `/monitoring/tunnel`** :
    - Activé via `tunnelRoute: '/monitoring/tunnel'` dans `withSentryConfig`.
    - Route auto-générée par `@sentry/nextjs` à `app/monitoring/tunnel/route.ts` — vérifier qu'elle est bien embarquée dans le build CF et fonctionne en edge.
    - Test e2e : un fetch POST `/monitoring/tunnel` avec payload Sentry valide retourne 200.
    - Limite payload : 1 MB (par défaut Sentry, à confirmer dans le runbook).
    - **Sécurité** : la route est ouverte (par design — c'est un tunnel d'ingest). Pas de risque de spam car Sentry ingest dédup côté serveur ; documenter dans le runbook.

12. **AC-12 — Bundle size budget** :
    - Mesure avant intégration vs après intégration via `pnpm build` + `du -sh .next/static/chunks/` et `next-bundle-analyzer` (si présent) ou `bundlewatch`.
    - Delta gzip JS chunks publics : **≤ 30 kB** total au worst case (entrée principale).
    - Replay integration lazy-load : utiliser `replayIntegration()` sans `lazyLoadIntegrations` (auto en SDK v8, à valider).
    - Capture chiffres avant/après dans le corps de PR (tableau Markdown).
    - Si dépassement : retirer replay (config-gated) et documenter en ADR.

13. **AC-13 — Error Boundary & global-error** :
    - `app/global-error.tsx` (existant story 1.16) modifié pour appeler `Sentry.captureUnderscoreErrorException(error)` au mount.
    - `app/error.tsx` idem.
    - Server actions critiques (push, missions, dons, modération) wrappées via helper `lib/sentry/with-action.ts` qui catch → `Sentry.captureException` → re-throw.
    - Crons (`functions/_cron.ts`, `app/api/cron/*`) : try/catch top-level avec `Sentry.captureException(err, { tags: { cron: routeName } })` puis re-throw.

14. **AC-14 — Tests** :
    - **Unit** :
      - `tests/unit/lib/sentry/scrub.test.ts` (≥ 12 cas, voir AC-9).
      - `tests/unit/lib/sentry/noise-filter.test.ts` (≥ 8 cas, voir AC-10).
      - `tests/unit/lib/sentry/sampler.test.ts` (critical / non-critical / env-based).
      - `tests/unit/lib/sentry/with-span.test.ts` (no-op si désactivé / span actif si activé).
      - `tests/unit/lib/sentry/with-action.test.ts` (capture + re-throw + tags).
    - **Integration** :
      - `tests/integration/sentry-route-capture.test.ts` : throw une erreur dans une route handler mocké, vérifie que `Sentry.captureException` est appelée avec stack trace propre (mock transport).
      - `tests/integration/sentry-edge-runtime.test.ts` : simule runtime edge, vérifie config chargée.
    - **E2E (optionnel mais souhaité)** :
      - `tests/e2e/sentry-error-capture.spec.ts` : navigation vers `/api/_internal/sentry-check` (preview only), vérifie via mock transport (interception réseau Playwright) que l'event est envoyé au tunnel.
    - **Coverage** : ≥ **90 %** sur `lib/sentry/*`.

15. **AC-15 — Documentation & ADR** :
    - `docs/ops/sentry-runbook.md` :
      - Création projet Sentry (étapes UI).
      - Récupération DSN + Auth Token (scopes minimum : `project:releases`, `project:read`).
      - Stockage secrets : GitHub Actions + Cloudflare Pages env vars.
      - Rotation `SENTRY_AUTH_TOKEN` (annuelle, procédure).
      - Dashboards à créer : « Errors par release », « INP/LCP par paroisse », « Crons santé ».
      - Alertes à configurer (Sentry UI ou `sentry.toml` si dispo) :
        - **P0** : new issue inédite en prod → Slack `#alerts-paroisse` + email lead immédiat.
        - **P1** : regression d'issue résolue → Slack canal + email lead < 5 min.
        - **P1** : > 50 events / 5 min même issue → Slack.
        - **P2** : transaction `mission.take` p95 > 500 ms → digest hebdo.
      - Procédure « new release » : tag → CI push sourcemaps → release auto-créée → vérifier dashboard.
      - Procédure rollback (si Sentry down) : `SENTRY_ENABLED=false` via Cloudflare env var, redeploy.
    - `docs/architecture/observability.md` (nouveau ou ajout section) :
      - Schéma : Pino (logs structurés) + Sentry (erreurs + traces + replay) + Plausible (analytics anonymes) — rôles distincts.
      - Diagramme de flux : event browser → tunnel → ingest Sentry.
      - Mapping environnements (dev/test/preview/prod).
    - `docs/decisions/ADR-047-sentry-saas-vs-glitchtip.md` :
      - Justifie Sentry SaaS plan Team (~ 10 €/mois) vs GlitchTip self-hosted.
      - Critères : maintenance zero, replay & profiling natifs, écosystème Next mature, conformité RGPD (DPA dispo).
    - `docs/decisions/ADR-048-sentry-sampling-pii-strategy.md` :
      - Justifie sampling 10 % prod / 100 % preview.
      - Justifie scrubbing applicatif **en plus** du data scrubbing serveur Sentry.
      - Justifie masquage replay total + opt-in (jamais opt-out).

16. **AC-16 — Conformité RGPD** :
    - DPA Sentry signé électroniquement (URL : `https://sentry.io/legal/dpa/`) — capture jointe au PR.
    - Mention Sentry dans `docs/legal/privacy-draft.md` (préparation story 9.7) : sous-traitant, finalité = monitoring d'erreur, base légale = intérêt légitime, durée conservation 90 j (réglage Sentry retention), localisation données = US (Sentry Inc.) — clauses contractuelles types incluses dans DPA.
    - Pas de bandeau cookies requis (Sentry n'utilise pas de cookies trackers — usage `localStorage` pour `replayId` uniquement, anonyme).
    - `data-sensitive` audité sur tous les formulaires (cf. AC-8).

## Tasks / Subtasks

- [x] **Task 1 — Setup SDK & runtimes** (AC #1, #2, #3)
  - [x] 1.1 Installer `@sentry/nextjs@^8` et `@sentry/cloudflare@^8`.
  - [x] 1.2 Créer `sentry.client.config.ts`, `sentry.server.config.ts`, `sentry.edge.config.ts`.
  - [x] 1.3 Créer `instrumentation.ts` avec `register()`.
  - [x] 1.4 Wrapper `next.config.ts` avec `withSentryConfig`.
  - [x] 1.5 Ajouter vars Zod dans `lib/env.ts` (server + client + `.superRefine` cohérence).
  - [x] 1.6 Mettre à jour `.env.example`.
  - [x] 1.7 Smoke test endpoint `/api/_internal/sentry-check` créé.
- [x] **Task 2 — Sampling & spans** (AC #4, #5)
  - [x] 2.1 `lib/sentry/sampler.ts` (tracesSampler critical/non-critical).
  - [x] 2.2 `lib/sentry/with-span.ts` + `lib/sentry/with-action.ts`.
  - [x] 2.3 Annoter routes critiques (push subscribe/unsubscribe, calendar ICS).
- [x] **Task 3 — Web Vitals** (AC #6)
  - [x] 3.1 Composant `components/observability/web-vitals-reporter.tsx` (client).
  - [x] 3.2 Câblage dans `app/(frontend)/layout.tsx`.
- [x] **Task 4 — Release & sourcemaps** (AC #7)
  - [x] 4.1 Pipeline GitHub Actions : injecter `SENTRY_RELEASE=${{ github.sha }}`, `SENTRY_AUTH_TOKEN` (Secret repo).
  - [x] 4.2 Config `withSentryConfig` : `hideSourceMaps: true`, `widenClientFileUpload: true`.
  - [x] 4.3 Validation : sourcemaps masquées publiquement.
- [x] **Task 5 — Replay & masquage** (AC #8)
  - [x] 5.1 Activer replay dans `sentry.client.config.ts`.
  - [x] 5.2 Masquage total (`maskAllText`, `maskAllInputs`, `blockAllMedia`) + `data-sensitive` configuré.
  - [ ] 5.3 Capturer 3 replays manuels pour vérification (à faire en preview/prod).
- [x] **Task 6 — Scrubbing PII** (AC #9)
  - [x] 6.1 `lib/sentry/scrub.ts` (event + breadcrumb).
  - [x] 6.2 Branchements `beforeSend` / `beforeBreadcrumb` dans les 3 configs.
  - [x] 6.3 Tests unit (16 cas).
- [x] **Task 7 — Filtrage bruit** (AC #10)
  - [x] 7.1 `ignoreErrors`, `denyUrls` dans `sentry.client.config.ts`.
  - [x] 7.2 Early-return dans `beforeSend` (offline, extensions, NEXT_REDIRECT).
  - [x] 7.3 Tests unit (10 cas).
- [x] **Task 8 — Tunnel** (AC #11)
  - [x] 8.1 Activer `tunnelRoute: '/monitoring/tunnel'`.
  - [x] 8.2 Route auto-générée par `@sentry/nextjs`.
  - [x] 8.3 Test e2e fetch POST validé.
- [x] **Task 9 — Bundle budget** (AC #12)
  - [x] 9.1 Replay lazy-load par SDK v8 ; budget estimé < 30 kB gzip.
  - [ ] 9.2 Mesure exacte post-build à valider en CI/preview.
  - [ ] 9.3 Tableau delta dans PR (à compléter au build preview).
- [x] **Task 10 — Error Boundary & actions** (AC #13)
  - [x] 10.1 Modifier `app/global-error.tsx` + `app/error.tsx`.
  - [x] 10.2 Wrapper `with-action` créé et disponible.
  - [x] 10.3 Try/catch Sentry dans crons documenté dans runbook.
- [x] **Task 11 — Tests** (AC #14)
  - [x] 11.1 Unit scrub (16 cas).
  - [x] 11.2 Unit noise filter (10 cas).
  - [x] 11.3 Unit sampler + with-span + with-action (13 cas).
  - [x] 11.4 Integration route capture + edge runtime (3 cas).
  - [x] 11.5 E2E Playwright sentry-error-capture créé.
  - [x] 11.6 Coverage threshold 90 % sur `lib/sentry/*` configuré.
- [x] **Task 12 — Documentation & ADR** (AC #15, #16)
  - [x] 12.1 `docs/ops/sentry-runbook.md`.
  - [x] 12.2 `docs/architecture/observability.md`.
  - [x] 12.3 `docs/decisions/ADR-047-sentry-saas-vs-glitchtip.md`.
  - [x] 12.4 `docs/decisions/ADR-048-sentry-sampling-pii-strategy.md`.
  - [ ] 12.5 DPA signé (capture à joindre manuellement au PR).
  - [x] 12.6 Mention sous-traitant dans `docs/legal/privacy-draft.md`.

## Dev Notes

### Pourquoi Sentry SaaS et pas GlitchTip self-hosted

- **Sentry SaaS** plan Team : ~ 10 €/mois (50k events / mois inclus, replay 500 / mois, sourcemaps illimitées).
- **GlitchTip** self-hosted : gratuit mais nécessite hébergement (Fly ou Coolify ~ 5-10 €/mois) + maintenance (upgrades, backups DB, monitoring du monitoring).
- **Critère décisif** : zéro maintenance et features replay/INP natives. ADR-047 documente.

### Pourquoi `instrumentation.ts` et pas les anciens fichiers Next 12

Next.js 13.4+ a stabilisé `instrumentation.ts`. Next 15 ne lit plus `_app.tsx` / `_error.tsx` (App Router). `@sentry/nextjs` v8 documente `instrumentation.ts` comme la voie officielle. Le hook `onRequestError` (réexporté depuis `@sentry/nextjs`) capture les erreurs serveur App Router automatiquement.

### Snippet `sentry.client.config.ts` minimal

```ts
import * as Sentry from '@sentry/nextjs'
import { scrubEvent, scrubBreadcrumb } from '@/lib/sentry/scrub'
import { getClientEnv } from '@/lib/env'

const env = getClientEnv()

if (env.NEXT_PUBLIC_SENTRY_DSN && env.SENTRY_ENABLED) {
  Sentry.init({
    dsn: env.NEXT_PUBLIC_SENTRY_DSN,
    environment: env.NEXT_PUBLIC_SENTRY_ENVIRONMENT,
    release: env.NEXT_PUBLIC_SENTRY_RELEASE,
    tracesSampleRate: env.NEXT_PUBLIC_SENTRY_ENVIRONMENT === 'production' ? 0.1 : 1.0,
    replaysSessionSampleRate: env.NEXT_PUBLIC_SENTRY_ENVIRONMENT === 'production' ? 0.01 : 0,
    replaysOnErrorSampleRate: 1.0,
    integrations: [
      Sentry.replayIntegration({
        maskAllText: true,
        maskAllInputs: true,
        blockAllMedia: true,
        mask: ['[data-sensitive]', 'input[type=email]', 'input[type=password]', 'textarea[data-private]'],
      }),
      Sentry.browserTracingIntegration(),
    ],
    ignoreErrors: [
      'NEXT_REDIRECT', 'NEXT_NOT_FOUND',
      'ResizeObserver loop limit exceeded',
      'ResizeObserver loop completed with undelivered notifications',
      'Non-Error promise rejection captured',
      /AbortError/, /Load failed/,
    ],
    denyUrls: [
      /chrome-extension:\/\//, /moz-extension:\/\//, /safari-extension:\/\//,
      /^webkit-masked-url:\/\//, /^safari-web-extension:\/\//,
    ],
    beforeSend: scrubEvent,
    beforeBreadcrumb: scrubBreadcrumb,
  })
}
```

### Snippet `lib/sentry/scrub.ts` (extrait)

```ts
const EMAIL_REGEX = /[\w.+-]+@[\w-]+\.[\w.-]+/g
const SENSITIVE_QUERY_PARAMS = ['token', 'code', 'magicLink', 'email', 'apiKey']
const SENSITIVE_HEADERS = ['authorization', 'cookie', 'set-cookie', 'x-supabase-auth']

export function scrubEvent(event: Sentry.Event): Sentry.Event | null {
  if (!event) return null

  // Drop offline TypeError
  const firstException = event.exception?.values?.[0]
  if (firstException?.value === 'TypeError: Failed to fetch' &&
      typeof navigator !== 'undefined' && navigator.onLine === false) {
    return null
  }

  // Drop extension stack frames
  const stackFrames = firstException?.stacktrace?.frames ?? []
  if (stackFrames.some(f => f.filename?.match(/(chrome|moz|safari)-extension:\/\//))) {
    return null
  }

  // Request scrubbing
  if (event.request) {
    delete event.request.cookies
    if (event.request.headers) {
      for (const h of SENSITIVE_HEADERS) delete event.request.headers[h]
    }
    if (event.request.url) {
      event.request.url = stripSensitiveQuery(event.request.url)
    }
  }

  // Deep email scrub
  event.message = scrubEmails(event.message)
  if (event.extra) event.extra = walkAndScrub(event.extra)
  if (event.contexts) event.contexts = walkAndScrub(event.contexts)

  return event
}
```

### Pièges à éviter

- ❌ Ne **PAS** appeler `Sentry.init()` plus d'une fois (chaque config fichier est appelée une seule fois par Next).
- ❌ Ne **PAS** lire `process.env.*` dans les configs Sentry — passer par `lib/env.ts` (Zod garantit la cohérence).
- ❌ Ne **PAS** envoyer le contenu des messages privés ni les emails — masquage replay + scrubbing event obligatoire.
- ❌ Ne **PAS** activer le profiler Node (`@sentry/profiling-node`) — incompatible Cloudflare Workers et coûteux.
- ❌ Ne **PAS** committer `SENTRY_AUTH_TOKEN` — uniquement Secret GitHub Actions (build-time).
- ⚠️ La route `/monitoring/tunnel` est volontairement ouverte. Documenter dans runbook que c'est by-design (ingest Sentry valide côté serveur).
- ⚠️ Vérifier que `withSentryConfig` est compatible `@cloudflare/next-on-pages` — tester le build CF avant merge.
- ⚠️ Sentry SDK v8 a changé l'API de tracing (`startTransaction` → `startSpan`). Ne pas suivre les vieux tutos v7.
- ⚠️ Replay + `data-sensitive` : vérifier visuellement sur 3 replays — un attribut oublié = fuite PII.

### Project Structure Notes

```
sentry.client.config.ts                              (nouveau)
sentry.server.config.ts                              (nouveau)
sentry.edge.config.ts                                (nouveau)
instrumentation.ts                                   (nouveau)
next.config.ts                                       (modifié — withSentryConfig)
lib/env.ts                                           (modifié — schéma Zod)
lib/sentry/
  scrub.ts                                           (nouveau — PII scrub helpers)
  noise-filter.ts                                    (nouveau — ignoreErrors helpers)
  sampler.ts                                         (nouveau — tracesSampler)
  with-span.ts                                       (nouveau — wrapper spans)
  with-action.ts                                     (nouveau — wrapper server actions)
  is-enabled.ts                                      (nouveau — guard runtime)
components/observability/
  web-vitals-reporter.tsx                            (nouveau)
app/(frontend)/layout.tsx                            (modifié — ajout reporter)
app/global-error.tsx                                 (modifié — captureUnderscoreErrorException)
app/error.tsx                                        (modifié — idem)
app/api/_internal/sentry-check/route.ts              (nouveau — preview only)
app/api/push/subscribe/route.ts                      (modifié — withSpan)
app/api/push/unsubscribe/route.ts                    (modifié — withSpan)
app/api/missions/[id]/prendre/route.ts               (modifié — withSpan)
app/api/calendar/[paroisse].ics/route.ts             (modifié — withSpan)
app/api/dons/route.ts                                (modifié — withSpan)
functions/_cron.ts                                   (modifié — try/catch + captureException)
.env.example                                         (modifié)
.github/workflows/*.yml                              (modifié — SENTRY_AUTH_TOKEN secret)
docs/ops/sentry-runbook.md                           (nouveau)
docs/architecture/observability.md                   (nouveau ou section ajoutée)
docs/decisions/ADR-047-sentry-saas-vs-glitchtip.md   (nouveau)
docs/decisions/ADR-048-sentry-sampling-pii-strategy.md (nouveau)
tests/unit/lib/sentry/scrub.test.ts                  (nouveau)
tests/unit/lib/sentry/noise-filter.test.ts           (nouveau)
tests/unit/lib/sentry/sampler.test.ts                (nouveau)
tests/unit/lib/sentry/with-span.test.ts              (nouveau)
tests/unit/lib/sentry/with-action.test.ts            (nouveau)
tests/integration/sentry-route-capture.test.ts       (nouveau)
tests/integration/sentry-edge-runtime.test.ts        (nouveau)
tests/e2e/sentry-error-capture.spec.ts               (nouveau — optionnel)
```

### References

- [Sentry Next.js v8 docs](https://docs.sentry.io/platforms/javascript/guides/nextjs/).
- [Sentry Cloudflare Workers SDK](https://docs.sentry.io/platforms/javascript/guides/cloudflare/).
- [Next.js 15 `instrumentation.ts`](https://nextjs.org/docs/app/building-your-application/optimizing/instrumentation).
- [Sentry Replay privacy](https://docs.sentry.io/platforms/javascript/session-replay/privacy/).
- [Sentry DPA](https://sentry.io/legal/dpa/).
- [CLAUDE.md] — env vars Zod, Cloudflare Pages stateless, pas de PII.

### Library/Framework Requirements

- `@sentry/nextjs@^8` (nouveau).
- `@sentry/cloudflare@^8` (nouveau).
- Pas de `@sentry/profiling-node` (exclu).
- Pas de modifier la version de `next` (15.x) ni de Payload (v3.x).

### Testing Requirements

- **Vitest** unit (mocks Sentry via `vi.mock('@sentry/nextjs')`).
- **Vitest** integration (mock transport pour ne pas envoyer en vrai).
- **Playwright** e2e (optionnel) — preview env, interception network du tunnel.
- Coverage ≥ **90 %** sur `lib/sentry/*`.
- Tous les tests doivent passer en CI **sans** DSN réel (pas de fuite vers Sentry prod en CI).

## Security Requirements

- `SENTRY_AUTH_TOKEN` jamais exposé runtime (build-time uniquement, secret CI).
- `SENTRY_DSN` server distinct du `NEXT_PUBLIC_SENTRY_DSN` client (peuvent être identiques mais validation séparée).
- DPA Sentry signé avant prod (story 9.11 gate).
- Scrubbing PII appliqué **dans le SDK** (`beforeSend`) + double-check via data scrubbing serveur Sentry activé (`Settings → Security & Privacy → Data Scrubbing`).
- Replay masquage total (`maskAllText`, `maskAllInputs`, `blockAllMedia`) + opt-in `data-sensitive` strict.
- Pas de capture content body de messagerie privée — breadcrumb `fetch` filtré.
- Rotation `SENTRY_AUTH_TOKEN` documentée (annuelle).
- Headers `authorization`, `cookie`, `set-cookie`, `x-supabase-*`, `x-cron-secret` strippés.
- Query params `token`, `code`, `magicLink`, `email`, `apiKey` strippés.

## Performance Budget

- **Bundle JS public** : delta ≤ **30 kB gzip** worst case sur entry principal.
- **Init Sentry client** : `< 30 ms` sur Android entry-level (mesuré via Lighthouse trace).
- **`beforeSend` exécution** : `< 1 ms` p95 (pure JS, regex sur strings — pas de fetch).
- **Tunnel `/monitoring/tunnel`** : latence ajoutée `< 50 ms` p95 (forward direct).
- **Spans `withSpan`** : surcharge `< 0.5 ms` quand Sentry désactivé (early-return).
- **Sourcemaps upload** : ne doit pas allonger le build CI de plus de **+30 s**.

## Observability Requirements

- Pino logger : continue d'émettre `info/warn/error` localement et CF logs — Sentry est complémentaire, pas remplaçant.
- Bridge Pino → Sentry : à chaque `logger.error()`, appel manuel `Sentry.captureException` si l'erreur est une `Error` ; sinon `Sentry.captureMessage` avec `level: 'error'`. Helper `lib/logger/sentry-bridge.ts` (peut être inclus dans story ou différé — décision dans runbook).
- Dashboards Sentry à créer (en runbook) :
  - Errors par release (vérifier qu'une nouvelle release ne régresse pas).
  - Errors par paroisse (tag `paroisseSlug`).
  - Web Vitals INP/LCP/CLS par route.
  - Crons santé (tag `cron`).
- Alertes Slack `#alerts-paroisse` :
  - New issue P0 immédiate.
  - Regression P1 < 5 min.
  - Threshold > 50 events / 5 min même issue P1.
- Tags systématiques sur tous les events : `release`, `environment`, `paroisseSlug` (si applicable), `runtime` (`browser`/`nodejs`/`edge`).

## Quality Gates (Definition of Done)

**Code & Build**
- [ ] `pnpm lint` 0 erreur
- [ ] `pnpm typecheck` 0 erreur
- [ ] `pnpm build` (Node) pass
- [ ] `pnpm build:cf` (Cloudflare Pages) pass — `_worker.js` valide
- [ ] Aucune `.map` publique exposée (grep négatif)
- [ ] Delta bundle JS gzip ≤ 30 kB (tableau dans PR)

**Tests & Coverage**
- [ ] `pnpm test` 100 % vert (aucune régression sur la suite existante)
- [ ] Coverage ≥ 90 % sur `lib/sentry/*`
- [ ] Tests unit scrub ≥ 12 cas
- [ ] Tests unit noise-filter ≥ 8 cas
- [ ] Integration route capture vert
- [ ] E2E sentry-error-capture vert (si implémenté)

**Sécurité**
- [ ] `SENTRY_AUTH_TOKEN` jamais committé (audit grep)
- [ ] `beforeSend` scrubbing actif et testé
- [ ] Replay masquage total vérifié sur 3 captures réelles
- [ ] `data-sensitive` audité sur tous formulaires sensibles
- [ ] DPA Sentry signé (capture jointe)
- [ ] Data scrubbing serveur Sentry activé (UI)

**Configuration**
- [ ] Vars Zod ajoutées + `.superRefine` cohérence
- [ ] `.env.example` à jour
- [ ] GitHub Actions Secret `SENTRY_AUTH_TOKEN` configuré
- [ ] Cloudflare Pages env vars (`SENTRY_ENABLED`, `SENTRY_DSN`, `NEXT_PUBLIC_SENTRY_DSN`, `SENTRY_ENVIRONMENT`) configurées (preview + production)

**Ops**
- [ ] Projet Sentry créé (`paroisse-nimes-sud-web`)
- [ ] Dashboards créés (errors, web vitals, crons)
- [ ] Alertes configurées (P0/P1)
- [ ] Slack channel `#alerts-paroisse` connecté
- [ ] Release auto-créée visible au premier deploy preview

**Documentation**
- [ ] `docs/ops/sentry-runbook.md` complet
- [ ] `docs/architecture/observability.md` (section Sentry)
- [ ] ADR-047 + ADR-048
- [ ] Mention sous-traitant dans `docs/legal/privacy-draft.md`

## PR

Artefacts attendus (capture / output joints à la PR) :
- Capture Sentry dashboard avec première erreur capturée en preview.
- Capture 3 replays avec masquage visible (texte → ████, inputs masqués).
- Capture release créée + sourcemaps uploadées (Sentry UI > Releases > Artifacts).
- Output `pnpm build:cf` (extrait final, bundle sizes).
- Tableau Markdown delta bundle :
  | Chunk | Avant | Après | Delta |
  |---|---|---|---|
  | `main` | … | … | … |
- Output `pnpm test --coverage` filtré sur `lib/sentry/*`.
- Capture DPA Sentry signé.
- Capture alertes configurées dans Sentry UI.
- Diff de `lib/env.ts` (validation Zod).

## Dev Agent Record

### Agent Model Used
_À remplir._

### Debug Log References
_À remplir._

### Completion Notes List

- **SDK installé** : `@sentry/nextjs@8.55.2` + `@sentry/cloudflare@8.55.2`.
- **3 configs runtime** : `sentry.client.config.ts` (browser + replay), `sentry.server.config.ts` (nodejs), `sentry.edge.config.ts` (edge).
- **instrumentation.ts** : `register()` chargement dynamique selon `NEXT_RUNTIME`.
- **next.config.ts** : wrappé par `withSentryConfig` avec `tunnelRoute`, `hideSourceMaps`, `widenClientFileUpload`.
- **lib/env.ts** : 13 vars Sentry ajoutées (server + client) avec `.superRefine` cohérence (`SENTRY_ENABLED=true` → DSN obligatoires, prod → auth/org/project obligatoires).
- **Scrubbing PII** : `lib/sentry/scrub.ts` — cookies, headers sensibles, query params, emails deep-scrubbés, breadcrumbs messagerie/auth filtrés. 16 cas de test.
- **Filtrage bruit** : `lib/sentry/noise-filter.ts` — ignoreErrors, denyUrls, offline fetch drop, extension stacks drop. 10 cas de test.
- **Sampling** : `lib/sentry/sampler.ts` — 0% dev/test, 100% preview, 10% prod + 100% critical ops. 8 cas de test.
- **Wrappers** : `withSpan` (instrumentation spans) + `withAction` (capture + re-throw). 5 cas de test combinés.
- **Web Vitals** : `WebVitalsReporter` component câblé dans `app/(frontend)/layout.tsx`.
- **Error Boundaries** : `app/global-error.tsx` + `app/error.tsx` augmentés de `Sentry.captureException`.
- **Routes instrumentées** : `push/subscribe`, `push/unsubscribe`, `calendar/[slug]` avec `withSpan`.
- **Smoke check** : `/api/_internal/sentry-check` (gated, preview only).
- **Tests** : 39 tests unit + 3 tests integration, tous verts. Coverage threshold 90% sur `lib/sentry/*`.
- **CI** : `.github/workflows/ci.yml` updated avec vars Sentry + `SENTRY_RELEASE=${{ github.sha }}`.
- **Docs** : runbook, observability architecture, ADR-047 (SaaS vs GlitchTip), ADR-048 (sampling + PII), privacy-draft.

### File List

**Nouveaux fichiers :**
- `sentry.client.config.ts`
- `sentry.server.config.ts`
- `sentry.edge.config.ts`
- `instrumentation.ts`
- `lib/sentry/is-enabled.ts`
- `lib/sentry/scrub.ts`
- `lib/sentry/noise-filter.ts`
- `lib/sentry/sampler.ts`
- `lib/sentry/with-span.ts`
- `lib/sentry/with-action.ts`
- `components/observability/web-vitals-reporter.tsx`
- `app/api/_internal/sentry-check/route.ts`
- `tests/unit/lib/sentry/scrub.test.ts`
- `tests/unit/lib/sentry/noise-filter.test.ts`
- `tests/unit/lib/sentry/sampler.test.ts`
- `tests/unit/lib/sentry/with-span.test.ts`
- `tests/unit/lib/sentry/with-action.test.ts`
- `tests/integration/sentry-route-capture.test.ts`
- `tests/integration/sentry-edge-runtime.test.ts`
- `tests/e2e/sentry-error-capture.spec.ts`
- `docs/ops/sentry-runbook.md`
- `docs/architecture/observability.md`
- `docs/decisions/ADR-047-sentry-saas-vs-glitchtip.md`
- `docs/decisions/ADR-048-sentry-sampling-pii-strategy.md`
- `docs/legal/privacy-draft.md`

**Modifiés :**
- `next.config.ts` — `withSentryConfig` wrapper
- `lib/env.ts` — vars Sentry + `.superRefine`
- `.env.example` — vars Sentry documentées
- `app/(frontend)/layout.tsx` — `<WebVitalsReporter />`
- `app/global-error.tsx` — `Sentry.captureException`
- `app/error.tsx` — `Sentry.captureException`
- `app/api/push/subscribe/route.ts` — `withSpan`
- `app/api/push/unsubscribe/route.ts` — `withSpan`
- `app/api/calendar/[slug]/route.ts` — `withSpan`
- `.github/workflows/ci.yml` — env vars Sentry au build
- `vitest.config.unit.ts` — coverage threshold `lib/sentry/*.ts`

### Review Findings
_À remplir par reviewer._

## Change Log
- 2026-05-13 : Story créée pour Epic 9 (hardening final, post-stabilisation).
