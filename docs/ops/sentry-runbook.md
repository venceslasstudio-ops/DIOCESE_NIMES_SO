# Runbook Sentry — Paroisse Nîmes Sud-Ouest

## Création du projet Sentry

1. Aller sur [sentry.io](https://sentry.io) → Sign up / Login
2. Créer l'organisation `nimes-sud-paroisses` (si non existante)
3. Créer le projet `paroisse-nimes-sud-web`
   - Platform : `javascript-nextjs`
4. Récupérer le **DSN** : `Settings → Client Keys → DSN`
5. Générer un **Auth Token** : `Settings → Auth Tokens → Create New Token`
   - Scopes minimum : `project:releases`, `project:read`

## Stockage des secrets

| Variable                 | Où                                    | Build-time | Runtime             |
| ------------------------ | ------------------------------------- | ---------- | ------------------- |
| `SENTRY_AUTH_TOKEN`      | GitHub Actions Secrets                | Oui        | Non                 |
| `SENTRY_ORG`             | GitHub Actions env + Cloudflare Pages | Oui        | Non                 |
| `SENTRY_PROJECT`         | GitHub Actions env + Cloudflare Pages | Oui        | Non                 |
| `SENTRY_DSN`             | Cloudflare Pages env vars             | Non        | Oui                 |
| `NEXT_PUBLIC_SENTRY_DSN` | Cloudflare Pages env vars             | Non        | Oui (bundle client) |
| `SENTRY_ENVIRONMENT`     | Cloudflare Pages env vars             | Non        | Oui                 |
| `SENTRY_RELEASE`         | CI injecte `GITHUB_SHA`               | Oui        | Oui                 |

## Rotation `SENTRY_AUTH_TOKEN`

- **Fréquence** : annuelle (calendrier : 1er janvier)
- **Procédure** :
  1. Générer nouveau token sur Sentry UI
  2. Mettre à jour `SENTRY_AUTH_TOKEN` dans GitHub Actions Secrets
  3. Supprimer l'ancien token dans Sentry UI
  4. Déclencher un build preview pour vérifier l'upload

## Dashboards Sentry à créer

| Nom                  | Filtres / Group by            |
| -------------------- | ----------------------------- |
| Errors par release   | `release`, 24h, top 10 issues |
| INP/LCP par paroisse | `paroisseSlug`, Web Vitals    |
| Crons santé          | `tag:cron`, events > 1h       |

## Alertes (Sentry UI)

| Priorité | Condition                               | Canal                                           |
| -------- | --------------------------------------- | ----------------------------------------------- |
| **P0**   | New issue inédite en prod               | Slack `#alerts-paroisse` + email lead           |
| **P1**   | Regression d'issue résolue              | Slack `#alerts-paroisse` + email lead (< 5 min) |
| **P1**   | > 50 events / 5 min même issue          | Slack `#alerts-paroisse`                        |
| **P2**   | Transaction `mission.take` p95 > 500 ms | Digest hebdo (email)                            |

## Procédure « new release »

1. Merge PR → tag push
2. CI build → upload sourcemaps automatique (`withSentryConfig`)
3. Release auto-créée dans Sentry (via `release: GITHUB_SHA`)
4. Vérifier dans Sentry UI → Releases → Artifacts

## Procédure rollback (Sentry down / trop de bruit)

1. Cloudflare Pages → Settings → Environment Variables
2. `SENTRY_ENABLED = false`
3. Redeploy
4. Aucun event ne sera envoyé ; les erreurs continuent d'être logguées par Pino

## Tunnel `/monitoring/tunnel`

- **Route** : auto-générée par `@sentry/nextjs` via `tunnelRoute`
- **Sécurité** : volontairement ouverte (Sentry ingest déduplique côté serveur)
- **Limite payload** : 1 MB (défaut Sentry)
- Pas de risque de spam significatif
