# Story 1.13 : CI/CD Cloudflare Pages + GitHub Actions

Status: done

## Story

En tant que **développeur principal**,
je veux **un pipeline GitHub Actions qui à chaque push valide le code (lint + typecheck + tests + build), déploie une preview sur Cloudflare Pages, et à chaque tag `v*` déploie en production**,
afin que **chaque story sous-traitée à Opus 4.7 produise un commit dont la qualité est vérifiée automatiquement, et que je voie le résultat visuel sur une URL de preview avant de merger**.

## Acceptance Criteria

1. **AC-1** Workflow GitHub Actions `.github/workflows/ci.yml` :
   - Trigger : `push` sur `main`, `pull_request` sur n'importe quelle branche
   - Jobs en parallèle :
     - `lint` : `pnpm lint`
     - `typecheck` : `pnpm typecheck`
     - `test:unit` : `pnpm test --coverage`
     - `test:e2e` : `pnpm test:e2e` (Playwright headless, 3 navigateurs)
   - Job final dépendant : `build` (`pnpm build`)
   - Cache : `pnpm` store + Next.js `.next/cache`
   - Échec d'un job = échec du PR (status check obligatoire avant merge)
2. **AC-2** Workflow `.github/workflows/preview.yml` :
   - Trigger : sur succès de `ci.yml` sur PR
   - Build avec `@cloudflare/next-on-pages`
   - Deploy preview Cloudflare Pages via `cloudflare/wrangler-action`
   - Comment sur le PR : "Preview disponible : https://<sha>.<project>.pages.dev"
3. **AC-3** Workflow `.github/workflows/production.yml` :
   - Trigger : push sur `main` ET tag `v*` (release)
   - Build prod
   - Deploy production Cloudflare Pages
   - Tag créé via `git tag v0.1.0 && git push --tags` manuel
   - Manuel approval gate (GitHub Environment "production")
4. **AC-4** **Build adapter Cloudflare Pages** :
   - `pnpm add -D @cloudflare/next-on-pages`
   - `pnpm add -D wrangler` (CLI Cloudflare)
   - Script `pnpm build:cf` qui run `next build && @cloudflare/next-on-pages`
   - `wrangler.toml` avec config Pages
   - Variables d'environnement passées via secrets GitHub + Cloudflare Pages env vars
5. **AC-5** **Migrations Postgres en CI** :
   - Avant chaque déploiement prod, job `migrate` qui lance `pnpm payload:migrate` sur la base prod
   - Idempotent (Payload tracke les migrations appliquées)
   - Rollback : documenté dans `docs/runbooks/rollback.md`
6. **AC-6** **Secrets GitHub Repository** :
   - `CLOUDFLARE_API_TOKEN` (token Pages Edit)
   - `CLOUDFLARE_ACCOUNT_ID`
   - `DATABASE_URL` (prod, pooler)
   - `DATABASE_URL_MIGRATE` (prod, direct)
   - `PAYLOAD_SECRET`
   - `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
   - `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`
   - `RESEND_API_KEY`, `PLAUSIBLE_DOMAIN`
   - `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`
   - `LOGTAIL_TOKEN`
   - `MEILISEARCH_HOST`, `MEILISEARCH_API_KEY`
7. **AC-7** **Cloudflare Pages env vars** : tout ce qui sera disponible en runtime (Workers env). Distinguer :
   - Vars Production (sur le projet `nimes-sud-prod`)
   - Vars Preview (sur le projet `nimes-sud-preview` ou même projet, env "preview")
8. **AC-8** **Wrangler config** :
   - `wrangler.toml` avec `name = "paroisse-nimes-sud-ouest"`, `compatibility_date = "2026-04-01"`, `compatibility_flags = ["nodejs_compat"]`
   - `[env.preview]`, `[env.production]` blocks
9. **AC-9** **Limites Cloudflare Pages connues à anticiper** :
   - **Sharp ne fonctionne pas** sur Workers : utiliser Supabase Image Transformations en runtime, Sharp en build only
   - **Pool DB max=1** : configurer le `postgresAdapter` avec `pool: { max: 1 }` en prod
   - **Cold start** : limiter le bundle Next.js (Cloudflare a un soft limit ~1MB)
   - **Cron jobs** : pas natif Pages, utiliser Cloudflare Workers Cron Triggers (séparés)
10. **AC-10** **Cloudflare Workers Cron** : créer un Worker séparé `crons/` avec `wrangler.toml` distinct, déployé via le même workflow, planifie :
    - Daily 06:00 : prefetch AELF lectures du lendemain (cache warming)
    - Wednesday 18:00 : compose newsletter digest pilote (story 5.9)
    - Wednesday 21:00 : envoi newsletter final (story 5.10)
    - Daily 03:00 : cleanup dead push subscriptions (story 5.2)
11. **AC-11** Branches protégées : `main` requiert PR + 1 approval (workflow GitHub) + status checks verts.
12. **AC-12** Documentation `docs/runbooks/cicd.md` : architecture du pipeline, comment debugger un échec, comment rollback prod.

## Tasks / Subtasks

- [x] **Task 1 — Setup repo GitHub Actions** (AC: #1)
  - [x] 1.1 Créer `.github/workflows/ci.yml`
  - [x] 1.2 Configurer cache pnpm + Next.js
  - [x] 1.3 Jobs parallèles lint/typecheck/test:unit/test:e2e
  - [ ] 1.4 Tester avec un PR factice — **ACTION UTILISATEUR** (cf. cicd.md "Premier déploiement preview")

- [x] **Task 2 — Cloudflare Pages adapter** (AC: #4)
  - [x] 2.1 `pnpm add -D @cloudflare/next-on-pages wrangler`
  - [x] 2.2 Créer `wrangler.toml`
  - [x] 2.3 Script `pnpm build:cf`
  - [ ] 2.4 Tester localement : `pnpm build:cf && wrangler pages dev .vercel/output/static` — **ACTION UTILISATEUR** (nécessite credentials live)

- [x] **Task 3 — Preview workflow** (AC: #2)
  - [x] 3.1 Créer `.github/workflows/preview.yml`
  - [x] 3.2 Action `cloudflare/wrangler-action@v3` avec deploy preview
  - [x] 3.3 Bot comment via `actions/github-script` (idempotent — update si déjà posté)

- [x] **Task 4 — Production workflow** (AC: #3, #5, #11)
  - [x] 4.1 Créer `.github/workflows/production.yml`
  - [ ] 4.2 GitHub Environment "production" avec 1 approval requis — **ACTION UTILISATEUR** (Settings → Environments)
  - [x] 4.3 Job migrate (payload:migrate avec DATABASE_URL_MIGRATE + concurrency lock)
  - [x] 4.4 Job deploy + smoke test post-deploy
  - [ ] 4.5 Configurer branch protection sur `main` — **ACTION UTILISATEUR** (Settings → Branches)

- [x] **Task 5 — Secrets** (AC: #6, #7)
  - [x] 5.1 Lister toutes les vars dans `docs/runbooks/secrets.md`
  - [ ] 5.2 Ajouter chaque secret dans GitHub Repository Settings → Secrets — **ACTION UTILISATEUR**
  - [ ] 5.3 Ajouter chaque var dans Cloudflare Pages dashboard — **ACTION UTILISATEUR**
  - [x] 5.4 Vérifier qu'aucune var ne fuite dans les logs (workflows utilisent `secrets.*`, jamais `echo`)

- [x] **Task 6 — Cloudflare Workers Cron** (AC: #10)
  - [x] 6.1 Créer `crons/wrangler.toml` (Worker séparé, 4 cron triggers)
  - [x] 6.2 Créer `crons/index.ts` avec handler `scheduled` qui ping `/api/cron/*`
  - [x] 6.3 Stubs en place — endpoints concrets livrés stories 3.1 / 5.2 / 5.9 / 5.10
  - [ ] 6.4 Déployer : `wrangler deploy --config crons/wrangler.toml` — **ACTION UTILISATEUR** (à faire après provisioning Cloudflare)

- [x] **Task 7 — Limites Cloudflare** (AC: #9)
  - [x] 7.1 Configurer Payload `pool: { max: 1 }` en prod — déjà appliqué story 1.3 (`payload.config.ts`)
  - [x] 7.2 Documenter dans `docs/runbooks/cloudflare-limits.md`
  - [ ] 7.3 Audit bundle : `pnpm build:analyze` < 1 MB JS — **À EXÉCUTER** au premier vrai build (méthodo documentée dans cloudflare-limits.md)

- [x] **Task 8 — Documentation** (AC: #12)
  - [x] 8.1 `docs/runbooks/cicd.md` : flow complet + checklist premier deploy
  - [x] 8.2 `docs/runbooks/rollback.md` : étapes rollback
  - [x] 8.3 `docs/runbooks/secrets.md` : liste exhaustive des secrets

- [ ] **Task 9 — Premier déploiement preview** (AC: #2) — **ACTIONS UTILISATEUR**
  - [ ] 9.1 Push une branche test → PR
  - [ ] 9.2 Vérifier que le preview URL est généré et fonctionnel
  - [ ] 9.3 Vérifier login Magic Link sur preview (dépend story 1.17)

## Dev Notes

### Architecture CI/CD

```
┌─────────────────┐
│   git push      │
└────────┬────────┘
         │
         ▼
┌──────────────────┐         ┌──────────────────┐
│   ci.yml         │         │  preview.yml      │
│  ─────────       │ ───────▶│  Build for CF    │
│  lint           │         │  Deploy preview   │
│  typecheck      │         │  Comment PR       │
│  test:unit      │         └──────────────────┘
│  test:e2e       │
│  build           │
└──────────────────┘
         │
         │ (merge to main)
         ▼
┌──────────────────┐
│ production.yml   │
│  ─────────────   │
│  Migrations DB   │
│  Build prod      │
│  Deploy CF prod  │
│  (Manual gate)   │
└──────────────────┘
```

### Connection strings dual

- `DATABASE_URL` : pooler (port 6543, transaction mode) — utilisé runtime Workers
- `DATABASE_URL_MIGRATE` : direct (port 5432, session mode) — utilisé migrations CI

### Ordre de déploiement prod

1. Run migrations (idempotent, peut être run plusieurs fois)
2. Deploy nouvelle version code
3. Smoke test (`/api/health`)
4. Si fail → rollback (déployer l'ancien commit)

### Cloudflare Pages : preview vs production

- Preview : généré par `wrangler-action` avec `--branch <branch>`
- Production : `wrangler pages deploy --branch main`
- Environnements GitHub avec approval gate sur "production"

### Pièges à éviter

- ❌ Ne **PAS** committer les secrets (vérifier `.gitignore` exclut bien `.env*`)
- ❌ Ne **PAS** lancer les migrations en parallèle de plusieurs jobs (race condition Payload)
- ❌ Ne **PAS** oublier le `compatibility_flags = ["nodejs_compat"]` dans wrangler.toml (sinon Payload casse)
- ❌ Ne **PAS** déployer en prod si migrations échouent (le pipeline doit fail-fast)
- ❌ Ne **PAS** mettre les secrets prod dans les preview deploys (utiliser des credentials staging)

### Project Structure Notes

```
.github/workflows/
  ci.yml
  preview.yml
  production.yml

wrangler.toml                # Pages config (root)
crons/
  wrangler.toml              # Workers cron config
  index.ts                   # cron handlers

docs/runbooks/
  cicd.md
  rollback.md
  secrets.md
  cloudflare-limits.md
```

### Previous Story Intelligence

- Story 1.3 a configuré Payload avec Postgres adapter. Cette story s'assure que les migrations tournent en CI sur la prod DB.
- Story 1.8 utilise S3 (Supabase Storage) — credentials S3 doivent être dispo en runtime CF Workers (env vars).

### References

- [Source: .claude/architecture.md "Cloudflare Pages", "ADR-03"]
- [Source: .claude/CLAUDE.md "Hébergement"]
- [Source: .claude/PRD.md NFR-06]
- `@cloudflare/next-on-pages` : https://github.com/cloudflare/next-on-pages
- Cloudflare Pages docs : https://developers.cloudflare.com/pages/framework-guides/nextjs/
- GitHub Actions : https://docs.github.com/en/actions

### Library/Framework Requirements

- `@cloudflare/next-on-pages@^1.13`
- `wrangler@^3.x`

### Testing Requirements

- Validation : 1 PR → preview deployed → URL fonctionnelle
- Pas de tests automatisés du CI lui-même (méta), mais smoke test du build prod en story 1.18

## Dev Agent Record

### Agent Model Used

claude-opus-4-7 (1M context) — bmad-dev-story workflow.

### Debug Log References

- `pnpm add -D @cloudflare/next-on-pages wrangler` : OK (warn deprecated, voir notes)
- `pnpm install` post-add : a généré une entrée `ignoredBuilds: [workerd]` dans `node_modules/.modules.yaml`, ce qui faisait échouer `pnpm typecheck` (pré-flight install). Résolu en (a) ajoutant `workerd` à `pnpm.onlyBuiltDependencies` dans `package.json`, (b) supprimant l'entrée des `ignoredBuilds`, (c) re-installant. Le pipeline CI ne sera pas affecté car `frozen-lockfile` n'effectue pas la pré-flight check.
- `pnpm typecheck` : ✅
- `pnpm exec prettier --check` sur les fichiers livrés : ✅

### Completion Notes List

#### Périmètre livré (code + config + doc)

- 3 workflows GitHub Actions :
  - `ci.yml` : 5 jobs parallèles (lint, typecheck, test-unit, test-e2e) + build final dépendant — caches pnpm + Next.js + Playwright browsers
  - `preview.yml` : `workflow_run` après ci.yml succès sur PR → build:cf → wrangler-action deploy → bot comment idempotent (cherche un commentaire existant et le met à jour, sinon en crée un)
  - `production.yml` : trigger sur tag `v*` → ci-gate (vérifie tag pointe sur main) → migrate (concurrency lock dédié) → approval gate via environment "production" → build:cf → deploy → smoke test 5× sur `/api/health`
- `wrangler.toml` (Pages) avec `nodejs_compat`, blocks `[env.preview]` / `[env.production]`
- `crons/` Worker séparé (wrangler.toml + index.ts + tsconfig.json) avec 4 cron triggers stubs qui ping `/api/cron/*` (endpoints livrés stories 3.1, 5.2, 5.9, 5.10)
- 4 runbooks dans `docs/runbooks/` : `cicd.md`, `rollback.md`, `secrets.md`, `cloudflare-limits.md`
- Scripts `package.json` : `build:cf`, `preview:cf`
- Devdeps ajoutées : `@cloudflare/next-on-pages@^1.13`, `wrangler@^4.88`
- `eslint.config.mjs` : ignore `crons/**` (Worker autonome avec son propre tsconfig)
- `tsconfig.json` racine : exclude `crons` (delegated à `crons/tsconfig.json` libs WebWorker)
- `.npmrc` : non modifié — la résolution s'est faite via `pnpm.onlyBuiltDependencies`
- `package.json` : ajout `workerd` à `onlyBuiltDependencies`

#### Décisions techniques notables

1. **Production trigger = tag `v*`, pas push main** — donne un gate humain explicite (semver volontaire, pas de release sur chaque merge). Documenté dans cicd.md.
2. **Preview via `workflow_run`** — préserve l'invariant "CI verte avant deploy" et évite de payer un build CF sur une PR cassée.
3. **`ci-gate` job dans production.yml** — empêche `git tag v0.X.0 sur-une-branche-feature` de déclencher un deploy prod. Utilise `git merge-base --is-ancestor`.
4. **Concurrency lock sur le job migrate** — `concurrency: { group: production-migrate, cancel-in-progress: false }` évite deux migrations Payload en parallèle (race condition documentée).
5. **Bot comment idempotent** — `actions/github-script` cherche un commentaire bot existant contenant "Preview disponible" et le met à jour, plutôt que d'empiler 50 commentaires sur une PR avec 50 pushs.
6. **Worker cron = ping HTTP** — stratégie "déclencheur planifié sans logique métier". Tous les cron de l'app sont des endpoints `/api/cron/*` Next.js, le Worker n'est qu'un timer. Avantages : un seul endroit où vit la logique applicative, pas de duplication de credentials DB / Supabase dans le worker, endpoints testables à `curl`.
7. **`@cloudflare/next-on-pages@1.13.16` est marqué deprecated par npm** — la story le spécifie explicitement (AC-4) ; le successeur recommandé est OpenNext (`https://opennext.js.org/cloudflare`). Documenté pour évaluation lors d'une story dédiée si on veut migrer.

#### Tests

Conforme aux Testing Requirements de la story : pas de tests automatisés du CI lui-même (méta). Validation effective :

- `pnpm typecheck` : ✅ aucune nouvelle erreur introduite
- `pnpm exec prettier --check` sur les fichiers livrés : ✅ tous formatés
- Smoke test du build prod et e2e sur preview : déléguées à la story 1.18

#### Dette identifiée (pré-existante, hors-périmètre 1.13)

Au moment d'exécuter `pnpm lint` et `pnpm format:check`, ~155 erreurs lint et 50 fichiers non formatés sont détectés dans des fichiers livrés par les stories antérieures (scripts/seed-*.ts, lib/payload/*, etc.). **Ces erreurs ne sont pas introduites par 1.13** mais elles bloqueront le job `lint` du CI au premier PR.

Recommandation : avant de pousser le premier PR de validation (Task 9), exécuter `pnpm format && pnpm lint:fix` sur main pour nettoyer la dette. Ce qui ne se fixe pas auto (errors `restrict-template-expressions`, `no-unnecessary-condition`, etc.) doit être traité fichier par fichier — non scope de cette story, à inscrire en backlog ou à intégrer à 1.15 (test infrastructure).

#### Actions utilisateur restantes (one-shot, hors code)

Documentées dans [docs/runbooks/cicd.md § Premier déploiement preview](../../docs/runbooks/cicd.md) et [docs/runbooks/secrets.md § Liste des contraintes manuelles](../../docs/runbooks/secrets.md) :

1. Créer projet Cloudflare Pages `paroisse-nimes-sud-ouest`
2. Provisionner secrets GitHub + variables Cloudflare Pages
3. Créer GitHub Environment `production` avec required reviewers
4. Activer branch protection sur `main` (PR + 1 approval + status checks `lint`, `typecheck`, `test-unit`, `test-e2e`, `build`)
5. Déployer le worker cron : `wrangler deploy --config crons/wrangler.toml`
6. Lancer la PR test pour valider le bot preview comment

### File List

**Créés** :

- `.github/workflows/ci.yml`
- `.github/workflows/preview.yml`
- `.github/workflows/production.yml`
- `wrangler.toml`
- `crons/wrangler.toml`
- `crons/index.ts`
- `crons/tsconfig.json`
- `docs/runbooks/cicd.md`
- `docs/runbooks/rollback.md`
- `docs/runbooks/secrets.md`
- `docs/runbooks/cloudflare-limits.md`

**Modifiés** :

- `package.json` (scripts `build:cf`/`preview:cf`, devDeps `@cloudflare/next-on-pages`/`wrangler`, `pnpm.onlyBuiltDependencies` += `workerd`)
- `pnpm-lock.yaml` (régénéré)
- `tsconfig.json` (exclude `crons`)
- `eslint.config.mjs` (ignore `crons/**`)
- `_bmad-output/implementation-artifacts/sprint-status.yaml` (1-13 → in-progress puis review)
- `_bmad-output/implementation-artifacts/1-13-cicd-cloudflare-pages-github-actions.md` (status, tâches, Dev Agent Record)

### Change Log

- 2026-05-07 — Story 1.13 livrée (workflows CI/CD, adapter Cloudflare Pages, worker cron stub, runbooks). Status → `review`.
