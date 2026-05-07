# CI/CD — Runbook

> Comment fonctionne le pipeline, comment debug un échec, et où chercher les logs.
> Stories 1.13 (CI/CD) et 1.18 (smoke E2E premier deploy).

## Architecture

```
┌────────────────────────────────────────────────────────────────────┐
│                          git push                                   │
└─────────────────────────┬──────────────────────────────────────────┘
                          │
              ┌───────────┴───────────┐
              ▼                       ▼
        push sur main         push de tag v* (release)
              │                       │
   ┌──────────▼─────────┐      ┌──────▼──────────────┐
   │  ci.yml             │      │  production.yml    │
   │  ────────           │      │  ─────────────     │
   │  • lint              │      │  • ci-gate         │
   │  • typecheck        │      │  • migrate (DDL)   │
   │  • test:unit       │      │  • approval gate   │
   │  • test:e2e        │      │  • build:cf        │
   │  • build           │      │  • deploy CF prod  │
   │  (status checks)   │      │  • smoke /health   │
   └──────────┬─────────┘      └────────────────────┘
              │
   ┌──────────▼─────────┐
   │  preview.yml       │  (déclenché sur succès ci.yml côté PR)
   │  ─────────────     │
   │  • build:cf        │
   │  • deploy CF preview│
   │  • commenter PR    │
   └────────────────────┘
```

## Workflows

### `ci.yml`

**Trigger :** `push` sur `main`, `pull_request` sur n'importe quelle branche.

**Jobs parallèles :**

| Job         | Commande                                             | Cache                            |
| ----------- | ---------------------------------------------------- | -------------------------------- |
| `lint`      | `pnpm lint && pnpm format:check`                     | pnpm store                       |
| `typecheck` | `pnpm typecheck`                                     | pnpm store                       |
| `test-unit` | `pnpm test:cov`                                      | pnpm store                       |
| `test-e2e`  | `pnpm test:e2e` (Playwright headless, 3 navigateurs) | pnpm store + Playwright browsers |

**Job final :** `build` (dépend des 4 précédents) → `pnpm build`.

### `preview.yml`

**Trigger :** `workflow_run` sur succès de `ci.yml` (uniquement événements PR).

Pourquoi `workflow_run` ? Permet de valider la PR (CI vert) AVANT de payer un build/deploy CF. Fail-fast.

Étapes : `pnpm install` → `pnpm build:cf` → `wrangler pages deploy` (branch = nom de la PR) → `actions/github-script` poste un commentaire "Preview disponible" sur la PR.

URL générée : `https://<sha7>.paroisse-nimes-sud-ouest.pages.dev`.

### `production.yml`

**Trigger :** push de tag `v*` (release manuelle).

**Pourquoi pas push sur main ?** Décision : on veut un gate humain explicite. Le merge sur main ne déploie pas en prod ; il faut taguer.

**Étapes :**

1. **`ci-gate`** — vérifie que le tag pointe vers un commit présent sur `main` (rejette `git tag v0.X HEAD` sur une branche feature)
2. **`migrate`** — `pnpm payload:migrate` avec `DATABASE_URL_MIGRATE` (session pooler) — concurrency group dédié pour bloquer toute migration parallèle
3. **Approval gate** — environment GitHub `production` requiert 1 approval manuel
4. **`build`** — `pnpm build:cf`
5. **`deploy`** — `wrangler pages deploy --branch main`
6. **Smoke test** — curl 5× sur `/api/health` (story 1.16 livre cet endpoint)

## Procédure de release

```bash
# 1. Merge PR sur main (CI doit être verte)
# 2. Pull main
git checkout main
git pull

# 3. Bump version (au choix : manuel ou via npm version)
npm version patch  # ou minor / major
# crée le commit "0.0.2" et le tag v0.0.2

# 4. Push commit + tag
git push origin main
git push origin v0.0.2

# 5. Aller sur GitHub → Actions → Production Deploy
#    Approuver le job de déploiement quand prompted
```

## Debug d'un échec CI

### `lint` ou `format:check` échoue

```bash
pnpm lint:fix
pnpm format
git commit -am "chore: lint+format"
```

### `typecheck` échoue

```bash
pnpm typecheck
# corriger les erreurs TS — souvent un type Payload pas régénéré :
pnpm payload:generate:types
```

### `test-unit` échoue

```bash
pnpm test:cov
# regarder le report dans coverage/
```

### `test-e2e` échoue

Télécharger les artefacts Playwright (screenshots, videos, traces) depuis l'onglet Actions → run → Artifacts.

```bash
pnpm test:e2e
# pour debug en local :
pnpm exec playwright test --debug
```

### `build` échoue

```bash
# reproduire localement avec les mêmes vars que CI :
NODE_ENV=production NEXT_PUBLIC_SITE_URL=https://nimes-sud.catholique.fr pnpm build
```

## Debug d'un échec preview/prod deploy

### Cloudflare Pages : build OK, runtime KO

```bash
# Voir les logs runtime du dernier deploy
wrangler pages deployment tail --project-name=paroisse-nimes-sud-ouest
```

Causes fréquentes :

- Variable d'env manquante côté Cloudflare → vérifier dashboard
- `DATABASE_URL` pointe vers le mauvais pooler (port 5432 au lieu de 6543) → corriger dans Cloudflare env vars
- Bundle dépasse la soft limit 1 MB → `pnpm build:analyze` puis dynamic imports

### Migration échoue

Voir [rollback.md](rollback.md). En résumé :

- Si la migration n'a pas été appliquée : corriger le fichier de migration, rebuild, redeploy
- Si la migration a été partiellement appliquée : restaurer depuis snapshot Supabase + re-run

## Branch protection

À activer manuellement sur GitHub Settings → Branches → `main` :

- ☑️ Require a pull request before merging (1 approval)
- ☑️ Require status checks to pass before merging
  - `lint`
  - `typecheck`
  - `test-unit`
  - `test-e2e`
  - `build`
- ☑️ Require branches to be up to date before merging
- ☑️ Do not allow bypassing the above settings

## Premier déploiement preview — checklist pas à pas

Une fois la story 1.13 mergée, voici la séquence de bring-up :

1. **Provisionner le projet Cloudflare Pages** :
   - Dashboard Cloudflare → Pages → "Create application" → Direct upload
   - Nom : `paroisse-nimes-sud-ouest`
   - Skip "connect to Git" (on déploie via GitHub Actions, pas via CF Git auto-deploy)
2. **Renseigner GitHub Secrets** (cf. [secrets.md](secrets.md))
3. **Renseigner Cloudflare Pages env vars** : Settings → Environment variables, pour `Production` ET `Preview`
4. **Activer environment GitHub `production`** : Settings → Environments → New environment "production" → Required reviewers : Samy
5. **Activer branch protection** : voir section ci-dessus
6. **Premier test** : `git checkout -b test/preview-deploy && git commit --allow-empty -m "test preview deploy" && git push`. Ouvrir une PR vers main. Vérifier :
   - CI passe (5 jobs)
   - preview.yml se déclenche après ci.yml
   - Un commentaire de bot apparaît sur la PR avec une URL `https://*.paroisse-nimes-sud-ouest.pages.dev`
   - L'URL preview répond HTTP 200 (page d'accueil chargée)
7. **Premier release prod** : merge la PR, puis `git tag v0.1.0 && git push origin v0.1.0` → approuver le déploiement dans GitHub Actions.

## Ressources

- Logs Cloudflare Pages : https://dash.cloudflare.com → Pages → projet → Deployments
- Logs migrations : Supabase Dashboard → Database → Migrations history
- Status checks GitHub : https://github.com/{owner}/{repo}/actions
- [secrets.md](secrets.md) : inventaire des secrets
- [rollback.md](rollback.md) : procédures de rollback
- [cloudflare-limits.md](cloudflare-limits.md) : limites Workers/Pages
