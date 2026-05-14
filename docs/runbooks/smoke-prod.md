# Runbook Smoke Prod

## Déclenchement

- Post-deploy Cloudflare Pages via `.github/workflows/smoke-prod.yml`
- Manuel : `gh workflow run smoke-prod.yml`

## Commande

```bash
BASE_URL=https://nimes-sud.catholique.fr \
  pnpm exec playwright test --grep '@smoke' --project=chromium
```

## Specs @smoke

- `home.spec.ts` — Home + sélecteur paroisse
- `auth-login.spec.ts` — Login magic link callback
- `annonces-feed.spec.ts` + `annonce-detail.spec.ts` — Feed & détail
- `calendrier.spec.ts` — Calendrier mensuel
- `ics-endpoints.spec.ts` — `/api/calendar/nde.ics` 200 + VCALENDAR

## Échec

- Vérifier Sentry + logs Cloudflare
- Rollback si 2 échecs consécutifs
- Notifier #ops sur Mattermost
