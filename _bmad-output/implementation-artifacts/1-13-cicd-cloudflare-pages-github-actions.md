# Story 1.13 : CI/CD Cloudflare Pages + GitHub Actions

Status: ready-for-dev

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

- [ ] **Task 1 — Setup repo GitHub Actions** (AC: #1)
  - [ ] 1.1 Créer `.github/workflows/ci.yml`
  - [ ] 1.2 Configurer cache pnpm + Next.js
  - [ ] 1.3 Jobs parallèles lint/typecheck/test:unit/test:e2e
  - [ ] 1.4 Tester avec un PR factice

- [ ] **Task 2 — Cloudflare Pages adapter** (AC: #4)
  - [ ] 2.1 `pnpm add -D @cloudflare/next-on-pages wrangler`
  - [ ] 2.2 Créer `wrangler.toml`
  - [ ] 2.3 Script `pnpm build:cf`
  - [ ] 2.4 Tester localement : `pnpm build:cf && wrangler pages dev .vercel/output/static`

- [ ] **Task 3 — Preview workflow** (AC: #2)
  - [ ] 3.1 Créer `.github/workflows/preview.yml`
  - [ ] 3.2 Action `cloudflare/wrangler-action@v3` avec deploy preview
  - [ ] 3.3 Bot comment via `actions/github-script` ou pré-built action

- [ ] **Task 4 — Production workflow** (AC: #3, #5, #11)
  - [ ] 4.1 Créer `.github/workflows/production.yml`
  - [ ] 4.2 GitHub Environment "production" avec 1 approval requis (config repo)
  - [ ] 4.3 Job migrate (payload:migrate)
  - [ ] 4.4 Job deploy
  - [ ] 4.5 Configurer branch protection sur `main`

- [ ] **Task 5 — Secrets** (AC: #6, #7)
  - [ ] 5.1 Lister toutes les vars dans `docs/runbooks/secrets.md`
  - [ ] 5.2 Ajouter chaque secret dans GitHub Repository Settings → Secrets
  - [ ] 5.3 Ajouter chaque var dans Cloudflare Pages dashboard
  - [ ] 5.4 Vérifier qu'aucune var ne fuite dans les logs

- [ ] **Task 6 — Cloudflare Workers Cron** (AC: #10)
  - [ ] 6.1 Créer `crons/wrangler.toml` (Worker séparé)
  - [ ] 6.2 Créer `crons/index.ts` avec handlers `scheduled`
  - [ ] 6.3 Pour cette story, juste les stubs (les cron concrets sont en stories 5.x)
  - [ ] 6.4 Déployer : `wrangler deploy --config crons/wrangler.toml`

- [ ] **Task 7 — Limites Cloudflare** (AC: #9)
  - [ ] 7.1 Configurer Payload `pool: { max: 1 }` en prod (via env detection)
  - [ ] 7.2 Documenter dans `docs/runbooks/cloudflare-limits.md`
  - [ ] 7.3 Audit bundle : `pnpm build:analyze` < 1 MB JS

- [ ] **Task 8 — Documentation** (AC: #12)
  - [ ] 8.1 `docs/runbooks/cicd.md` : flow complet
  - [ ] 8.2 `docs/runbooks/rollback.md` : étapes rollback
  - [ ] 8.3 `docs/runbooks/secrets.md` : liste exhaustive des secrets

- [ ] **Task 9 — Premier déploiement preview** (AC: #2)
  - [ ] 9.1 Push une branche test → PR
  - [ ] 9.2 Vérifier que le preview URL est généré et fonctionnel
  - [ ] 9.3 Vérifier login Magic Link sur preview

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
### Debug Log References
### Completion Notes List
### File List
