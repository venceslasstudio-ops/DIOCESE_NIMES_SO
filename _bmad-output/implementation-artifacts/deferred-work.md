# Deferred Work

## Deferred from: code review of 1-15-test-infrastructure-vitest-playwright-coverage (2026-05-07)

- **W01 — detectWebgl SSR branch non testable en jsdom** : `typeof window === 'undefined'` ne peut pas être forcé dans jsdom ; branch SSR exclue de la mesure. Tester via E2E Node context si nécessaire.
- **W02 — detectWebgl : `WEBGL_debug_renderer_info` extension unavailable path non couvert** : GPU supportant WebGL mais pas l'extension debug → classifié `'webgl'` par défaut. Ajouter un test mock en story 1.17+.
- **W03 — paginate : contenu cursor non vérifié + ascending sort non testé** : le cursor encode `createdAt__id` mais les tests vérifient seulement la forme `__`. Path tri ascendant (`greater_than`) entièrement non testé.
- **W04 — sanitize-svg : vecteurs `<use href>` / `<foreignObject>` non testés** : AC-7 ne les mentionne pas ; à ajouter dans le durcissement sécurité story 9.4.
- **W05 — getCurrentUser : `payload.find` rejection + état Supabase ambigu non couverts** : error+user simultanément ou secondary failure Payload → behavior non spécifié.
- **W06 — resetDbForE2E sans locking → race condition DB live** : `fullyParallel: true` avec 5 projects peut déclencher plusieurs resets concurrents sur l'instance Supabase partagée. À traiter si des tests E2E deviennent flaky.
- **W07 — `passWithNoTests: true` dans `vitest.config.integration.ts`** : peut masquer des erreurs de collecte de fichiers. Surveiller lors de l'écriture des premiers tests d'intégration.
- **W08 — accessControlMultiParoisse : shape du where-filter vérifiée sans les valeurs** : `expect(result).toHaveProperty('paroisse.slug')` ne valide pas que les slugs sont corrects. Renforcer les assertions en story 2.x avec les données fixtures complètes.

## Deferred from: code review of story-1.3 (2026-05-07)

- Sharp incompatible Cloudflare Workers — sera traité par story 1.13 (loader Cloudflare Image Resizing + Supabase Storage transformations).
- `app/(payload)/admin/importMap.js` placeholder vide — régénéré post-provisioning Supabase via `pnpm payload:generate:importmap` (runbook §7).
- Runbook placé sous `docs/runbooks/payload-bootstrap.md` au lieu de `_bmad-output/planning-artifacts/runbooks/...` — déviation acceptée (cf. Task 10.1).
- Production pool `max: 1` — choix d'architecture documenté Dev Notes (compense le pooler PgBouncer transaction mode).

## Deferred from: story 1.4 — Supabase Auth bridge (2026-05-07)

**Bloqueur de login utilisateur final — à exécuter AVANT story 1.17 (login UI) ou 1.18 (smoke E2E).**

Actions dashboard Supabase (cf. `docs/runbooks/supabase-auth-bridge.md` §1) :

- [ ] **Auth → Sign In/Up** : activer signup + confirm email
- [ ] **Auth → Providers → Email** : activer Magic Link
- [ ] **Auth → Providers → Google** : créer OAuth client (Google Cloud Console), URI redirect `https://pwkguejpxaiilzdajlkk.supabase.co/auth/v1/callback`, copier Client ID + Secret dans Supabase
- [ ] **Auth → URL Configuration** : Site URL `http://localhost:3000` + Additional Redirect URLs (localhost, `*.pages.dev`, prod, avec et sans `?next=*`)
- [ ] **Auth → Email Templates** (FR sobre) : Magic Link, Confirm signup, Change Email
- [ ] Test E2E manuel après config : `/admin-login` → email reçu → clic → arrive sur `/admin` (AC-12)
- [ ] Test E2E Google OAuth (AC-13) — requiert UI bouton Google de la story 1.17

Autres reports story 1.4 :

- [ ] `pnpm supabase:types` — nécessite `supabase login` interactif. Stub `database.types.ts` suffit tant que la table `utilisateurs` n'est pas manipulée via supabase-js.
- [ ] `requireParish(slug)` helper — story 1.7 quand la collection paroisses sera dispo.
- [ ] Tests unitaires des helpers `getCurrentUser`/`requireAuth`/`requireRole` — story 1.15 (test infra).
- [ ] UI publique `/connexion` (Magic Link + Google + dialog "Pourquoi se connecter ?") — AC-8 partiel : seul `/admin-login` est implémenté ici. Story 1.17.

## Deferred from: story 1.5 — Globals Payload (2026-05-07)

- `Settings.defaultParish` — la collection `paroisses` n'existe pas encore (story 1.6). Champ déclaré comme `relationship → utilisateurs` en placeholder neutre (valeur reste null). Story 1.6 : convertir en `relationship → paroisses` et seeder à `bethleem`.
- `Branding.{logoMain,logoFooter,appIconSvg,ogDefaultImage}` — champs déclarés en `text` (URL/path) car la collection `medias` est arrivée en parallèle (story 1.8) ; conversion en `relationship → medias` à faire en story 1.8 ou 1.9 avec migration de données associée.
- Contenu réel des `LegalTexts` (mentions, CGU, confidentialité) — placeholders Lexical "À rédiger" pour l'instant ; rédaction en story 9.7.


## Deferred from: story 1.6 — Paroisses (2026-05-07)

- **Coordonnées GPS approximatives** seedées pour les 5 paroisses (lat/lng inférés à partir des quartiers de Nîmes). À vérifier et raffiner via messes.info / Google Maps avant impact navigation utilisateur (story 9.8 ou seed final pré-prod).
- **Adresses postales / téléphones / e-mails** non seedés — à compléter en story 9.8 avec les coordonnées validées par les pôles paroissiaux.
- **Filtre `update` contributeur par `paroisses_contrib`** : aujourd'hui les 3 rôles (super-admin, pretre, contributeur) peuvent updater toutes les paroisses. Filtre fin (where clause sur `slug ∈ user.paroisses_contrib`) ajouté en story 1.7.
- **`photoCouv` en relation → medias** : actuellement déclaré en `text` (URL). Conversion en story 1.8/1.9 avec migration de données.
- **Hook `beforeChange` slug-locked complet** : pour l'instant on bloque tout changement de slug ; la vérification "aucun document aval ne référence" deviendra réelle quand les collections aval (Annonces, Évents, Homélies…) existeront (epic 2+).

## Deferred from: story 1.7 — Utilisateurs RBAC (2026-05-07)

- **Champ `photo`** déclaré en `text` (URL) — conversion en `relationship → medias` à faire en story 1.8/1.9 avec migration de données.
- **Tests unitaires `lib/payload/access.test.ts`** — différés à story 1.15 (Vitest pas encore en place).
- **Seed des 4 users de test** (pretre@, contributeur-nde@, moderateur@) — non implémenté ; le super-admin créera ces comptes manuellement via l'admin Payload + Supabase. Ré-évaluer en story 1.18 (smoke E2E) ou 1.15 (test infra) si nécessaire.
- **Validation E2E (AC-12)** — différée : nécessite la collection Annonces (story 2.2) pour tester un contributeur NDE bloqué sur Bethléem. Re-tester en story 2.x.
- **`acceptedCguVersion` / `acceptedConfidentialiteVersion`** — champs posés mais non consommés ; logique de ré-acceptation côté front en story 9.7.

## Deferred from: story 1.8 — Medias collection + Supabase Storage (2026-05-07)

**Bloqueur des uploads en environnement dev/preview — à exécuter avant de tester l'admin Payload sur médias.**

Provisioning Supabase Storage (Dashboard) — Task 1 de la story :

- [ ] **Storage → New bucket** : nom `medias`, **Public bucket** = ON (lecture CDN publique).
- [ ] **Storage → Policies** : `INSERT`/`UPDATE`/`DELETE` réservés à `auth.role() = 'service_role'` (Payload utilise les S3 keys, qui mappent au service_role). `SELECT` autorisé en public.
- [ ] **Storage → Configuration → CORS** : autoriser `http://localhost:3000`, `https://*.pages.dev`, `https://nimes-sud.catholique.fr` ; méthodes `GET, HEAD, PUT, POST` ; headers `*` ; **expose** `Content-Range`, `Content-Length`, `Accept-Ranges` (Range requests audio HTML5).
- [ ] **Project Settings → Storage → S3 Access Keys** : générer une paire (label "payload-prod-medias"), copier dans `.env` :
  - `SUPABASE_STORAGE_ENDPOINT=https://pwkguejpxaiilzdajlkk.supabase.co/storage/v1/s3`
  - `S3_ACCESS_KEY_ID=...`, `S3_SECRET_ACCESS_KEY=...`
  - `S3_BUCKET_MEDIAS=medias`, `S3_REGION=eu-west-3`

Autres reports :

- [ ] **Tests unitaires `sanitize-svg.ts`** (3 cas minimum : SVG safe, `<script>`, `onclick`) — reportés story 1.15 (Vitest).
- [ ] **Validation E2E manuelle (AC-13 / Task 8)** : upload image 2 Mo → 5 sizes générées dans bucket ; image 15 Mo → reject ; SVG malicieux → sanitized ; PDF 5 Mo → OK ; URL CDN publique vérifiée. À jouer après provisioning dashboard.
- [ ] **Quota par paroisse** : aujourd'hui le hook `afterChange` log seulement le total cumulé global. Avec `Paroisses` désormais disponible (story 1.6), basculer sur un `find({ where: { paroisse: { equals: pid } } })` + comparaison vs `MEDIAS_PAROISSE_QUOTA_BYTES`. Vue Postgres dédiée → story 6.x dashboard quota.
- [ ] **RBAC central** : helpers `canDraft`/`canPublish`/`canModerate` actuellement inline dans `Medias.ts`. À extraire en `lib/payload/access.ts` lors de la story 1.7.
- [ ] **Conversion `Branding.{logoMain,...}`, `Paroisses.photoCouv`, `Utilisateurs.photo`** en `relationship → medias` — la collection est dispo, à faire dans une migration de données dédiée (story 1.9 helpers ou ad-hoc).

## Deferred from: code review of story-1.10 (2026-05-07)
- Pas de `<Suspense>` boundary explicite (utilise `dynamic({ssr:false, loading: ()=>null})` — équivalent fonctionnel)
- `NotificationBadge count` hardcodé à 0 (branche morte jusqu'à story 5.3)
- `devicePixelRatio` non observé runtime (DPR snapshot au mount, cas marginal multi-écran)
- HEX_RE limité au 6-digit (strictness intentionnelle)
- Ordre Tab : nav en fin de body (ré-architecture future)
- `dynamic({ssr:false})` dans Client Component (warning Next 15 deprecated, refactor)

## Deferred from: code review of story-1.11 (2026-05-07)
- AC-7 (SW cache strategy) couvert par story 1.12
- `requestIdleCallback`/`cancelIdleCallback` polyfill mismatch (HMR Safari, cas dégénéré)
- AC-12 lazy-import audit réel (dépend du patch `withBundleAnalyzer`)

## Deferred from: code review of story-1.10 fresh review (2026-05-07)
- Le script `pnpm lint -- <paths>` scanne encore tout le repo et remonte des erreurs hors périmètre, empêchant une validation lint ciblée fiable.

## Deferred from: code review of story-1.11 fresh review (2026-05-07)
- Le script `test:e2e` est encore un stub jusqu'à la story 1.15 ; l'AC-10 ne peut pas être exécuté maintenant.

## Deferred from: code review of 1-16-error-boundaries-logging-404-500 (2026-05-07)

- **W1 — `maintenanceCache` stale entre cold starts Cloudflare** : limitation inhérente aux isolates edge, le cache 60s peut retarder la désactivation de la maintenance après un cold start. Non contournable sans KV/Durable Object.
- **W2 — Rate limiter LRU réinitialisé à chaque cold start** : en serverless, l'état in-memory est perdu. Le rate-limit est best-effort et acceptable pour ce cas d'usage.
- **W3 — Liens paroisses sur page offline non pré-cachés dans le SW** : les routes `/paroisses/[slug]` ajoutées dans `offline/page.tsx` ne sont pas dans la stratégie de cache SW. Liens inutilisables hors ligne. À traiter lors du renforcement du SW (story 2.x ou 9.x).
- **W4 — Sentry log absent sur la page 404** : explicitement délégué à story 9.1 (Sentry integration).
- **W5 — `extra` avec références circulaires — JSON.stringify silencieux** : si `ctx.extra` contient des références circulaires, le fetch est silencieusement droppé. Cas extrême, logging failure already silenced by design.
- **W6 — Erreurs throttlées après MAX_ERRORS silencieusement perdues** : comportement throttle by design. Opérateurs peuvent rater des error storms. Envisager un counter Logtail dédié dans une future story hardening.
- **W7 — Race condition TTL LRUCache entre `.get()` et `.set()`** : théorique sur requêtes concurrentes identiques. Non bloquant pour les volumes attendus.
- **W8 — Pas de test E2E pour le pipeline complet client-throw → POST `/api/logs/client-error`** : le test intégration unitaire couvre le handler en isolation. Full E2E (throw en browser → intercept network) complexe à mettre en place ; à ajouter en story 9.10 (acceptance tests finaux).
- **W9 — Pas de header `Retry-After` sur la redirection 302 maintenance** : nice-to-have pour les crawlers et monitoring. À ajouter si UptimeRobot signale des faux positifs.

## Deferred from: code review of 1-9-payload-types-lib-helpers (2026-05-07)

- `_serialize` laisse passer les instances de classes custom (prototype ≠ Object.prototype) sans sérialisation — by design pour v1, documenter dans le JSDoc quand la feature nécessitera des types custom.
- Bits Lexical `4` (strikethrough) et `16` (code inline) non gérés dans `renderText` — AC-4 ne demande que bold/italic/underline ; à compléter si un contributeur signale que ces formats ne s'affichent pas dans le feed.
- Si `tsc --noEmit` échoue dans pre-commit, lint-staged ne tourne pas et l'auto-régénération n'est pas déclenchée — limitation d'ordre d'exécution Husky ; à revisiter story 1.15 quand les tests seront en place (pre-commit pourrait être restructuré).
- `Buffer → base64` sans marqueur d'encodage — choix v1 acceptable ; à documenter explicitement si un champ `Buffer` est consommé côté Client Component.
- Double-cast `as Paroisse[]` + `as Serialized<Paroisse>[]` dans la page démo dev-only — acceptable pour du code de démonstration.
## Deferred from: code review of 2-9-filtre-badwords-fr-editable.md (2026-05-08)
- [Security] Missing Input Validation for Regex Metacharacters in Admin UI. `BadwordList.ts` hook normalizes but doesn't reject regex metacharacters. [globals/BadwordList.ts]
- [Observability] Missing Observability Implementation (Sentry & Plausible). Hook implements `logger.info` but omits Sentry tags and Plausible events. [hooks/checkBadwordsAnnonce.ts]
## Deferred from: code review of 2-8-signalement-ticket-moderation.md\n- Intégration du bouton Signaler pour l'annonce (Wrapper mal placé) [app/(frontend)/annonces/[slug]/page.tsx:218] — deferred, pre-existing (kept near ShareButton)
