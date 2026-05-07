# Secrets & Variables d'environnement — Runbook

> Source de vérité pour tous les secrets et vars utilisés par le projet.
> Référence Stories 1.13 (CI/CD) et 1.14 (provisioning Resend / Plausible / VAPID / Logtail).

## Principe

Trois plans de stockage :

| Stockage                                        | Usage                                                                      |
| ----------------------------------------------- | -------------------------------------------------------------------------- |
| **GitHub Repository → Settings → Secrets**      | Build & deploy CI/CD (workflows `ci.yml`, `preview.yml`, `production.yml`) |
| **Cloudflare Pages → Project → Settings → Env** | Runtime Workers (request handlers Next.js, runtime Payload)                |
| **`.env.local` (jamais committé)**              | Dev local                                                                  |

Les workflows GitHub Actions injectent les secrets nécessaires au build (Payload `secret`, `DATABASE_URL` migrate, etc.). Le runtime se sert de Cloudflare Pages env vars.

## Inventaire complet

### Cloudflare (CI/CD)

| Secret                  | Scope       | Description                                              |
| ----------------------- | ----------- | -------------------------------------------------------- |
| `CLOUDFLARE_API_TOKEN`  | GitHub repo | Token API avec permissions `Pages:Edit` (preview + prod) |
| `CLOUDFLARE_ACCOUNT_ID` | GitHub repo | ID compte Cloudflare (Dashboard → barre latérale droite) |

### Database

| Secret                 | Scope                     | Description                                                                         |
| ---------------------- | ------------------------- | ----------------------------------------------------------------------------------- |
| `DATABASE_URL`         | GitHub + Cloudflare Pages | **Transaction pooler** Supabase (port 6543) — runtime Workers                       |
| `DATABASE_URL_MIGRATE` | GitHub repo               | **Session pooler** Supabase (port 5432) — supporte transactions DDL pour migrations |
| `PREVIEW_DATABASE_URL` | GitHub repo               | Pooler session pointant vers une DB staging (idéalement projet Supabase distinct)   |

### Payload

| Secret                   | Scope                     | Description                                           |
| ------------------------ | ------------------------- | ----------------------------------------------------- |
| `PAYLOAD_SECRET`         | GitHub + Cloudflare Pages | Génération JWT/cookies admin — `openssl rand -hex 32` |
| `PREVIEW_PAYLOAD_SECRET` | GitHub repo               | Variante distincte pour les previews (isolation)      |

### Supabase

| Secret                                                      | Scope                       | Description                                                         |
| ----------------------------------------------------------- | --------------------------- | ------------------------------------------------------------------- |
| `SUPABASE_URL`                                              | GitHub + Cloudflare Pages   | `https://pwkguejpxaiilzdajlkk.supabase.co`                          |
| `SUPABASE_PUBLISHABLE_KEY` (ex `SUPABASE_ANON_KEY`)         | GitHub + Cloudflare Pages   | Clé publique (browser + server) — nouveau format `sb_publishable_*` |
| `SUPABASE_SECRET_KEY` (ex `SUPABASE_SERVICE_ROLE_KEY`)      | Cloudflare Pages uniquement | Clé serveur — JAMAIS exposée au bundle client. Format `sb_secret_*` |
| `PREVIEW_SUPABASE_URL` / `PREVIEW_SUPABASE_PUBLISHABLE_KEY` | GitHub repo                 | Variantes preview (DB staging si distincte)                         |

### Storage S3 (Supabase Storage)

| Secret                      | Scope                  | Description                               |
| --------------------------- | ---------------------- | ----------------------------------------- |
| `S3_ACCESS_KEY_ID`          | Cloudflare Pages       | Access key Supabase Storage S3-compatible |
| `S3_SECRET_ACCESS_KEY`      | Cloudflare Pages       | Secret key associée                       |
| `S3_BUCKET_MEDIAS`          | Cloudflare Pages (var) | Nom du bucket — défaut `medias`           |
| `S3_REGION`                 | Cloudflare Pages (var) | Défaut `eu-west-3`                        |
| `SUPABASE_STORAGE_ENDPOINT` | Cloudflare Pages       | `https://[ref].supabase.co/storage/v1/s3` |

### Email & analytics (story 1.14)

| Secret             | Scope                  | Description                                   |
| ------------------ | ---------------------- | --------------------------------------------- |
| `RESEND_API_KEY`   | Cloudflare Pages       | Resend transactional email                    |
| `PLAUSIBLE_DOMAIN` | Cloudflare Pages (var) | Domaine analytics — `nimes-sud.catholique.fr` |

### Web Push (story 1.14 / 5.x)

| Secret              | Scope                            | Description                                                 |
| ------------------- | -------------------------------- | ----------------------------------------------------------- |
| `VAPID_PUBLIC_KEY`  | Cloudflare Pages + bundle client | Clé publique VAPID — exposée (NEXT_PUBLIC_VAPID_PUBLIC_KEY) |
| `VAPID_PRIVATE_KEY` | Cloudflare Pages                 | Clé privée VAPID — server only                              |

### Observabilité (story 1.16)

| Secret          | Scope            | Description                         |
| --------------- | ---------------- | ----------------------------------- |
| `LOGTAIL_TOKEN` | Cloudflare Pages | Source token Logtail (Better Stack) |

### Search (story 8.7+)

| Secret                | Scope                  | Description                          |
| --------------------- | ---------------------- | ------------------------------------ |
| `MEILISEARCH_HOST`    | Cloudflare Pages (var) | URL instance Meilisearch self-hosted |
| `MEILISEARCH_API_KEY` | Cloudflare Pages       | API key Meilisearch                  |

## Procédure d'ajout d'un secret

### GitHub

```bash
gh secret set CLOUDFLARE_API_TOKEN --body "$TOKEN"
gh secret set DATABASE_URL --body "$URL"
# ...
```

Ou Dashboard → `Settings → Secrets and variables → Actions → New repository secret`.

### Cloudflare Pages

Dashboard → projet `paroisse-nimes-sud-ouest` → `Settings → Environment variables` → ajouter pour l'env `Production` ET `Preview`.

Ou en CLI : `wrangler pages secret put DATABASE_URL --project-name=paroisse-nimes-sud-ouest`.

## Vérifications de sécurité

- [ ] Aucun secret n'apparaît dans `git log` ou `git grep`
- [ ] `.env*` est dans `.gitignore` (vérifié)
- [ ] Les workflows n'utilisent jamais `echo $SECRET` ou `cat $SECRET`
- [ ] `PAYLOAD_SECRET` preview ≠ prod (isolation)
- [ ] `SUPABASE_SECRET_KEY` n'est jamais préfixée `NEXT_PUBLIC_` (sinon inlinée client)

## En cas de fuite

1. **Rotation immédiate** depuis le service source (Cloudflare → regen token, Supabase → revoke key, Resend → revoke key, etc.)
2. Mise à jour du secret dans GitHub + Cloudflare Pages
3. Si commit de secret (catastrophe) : `git filter-repo` + force push + rotation **immédiate** des credentials affectés
4. Postmortem dans `_bmad-output/postmortems/`

## Liste des contraintes manuelles à exécuter (one-shot setup)

- [ ] Créer un projet Cloudflare Pages `paroisse-nimes-sud-ouest`
- [ ] Renseigner les secrets ci-dessus dans GitHub `Settings → Secrets`
- [ ] Renseigner les variables runtime dans Cloudflare Pages `Settings → Environment Variables`
- [ ] Activer l'environment GitHub `production` avec `Required reviewers = Samy` (1 approval)
- [ ] Activer la branch protection sur `main` : PR + 1 approval + status checks `lint`, `typecheck`, `test-unit`, `test-e2e`, `build` requis
