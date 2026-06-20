# Setup — Cron triggers (GitHub Actions)

> Le worker Cloudflare est **abandonné** (déploiement 100 % Vercel). Les crons
> sont déclenchés par **GitHub Actions** (`.github/workflows/cron.yml`), qui
> appelle les endpoints `/api/cron/*` du site Vercel. Vercel Hobby ne permet pas
> de crons plus fréquents qu'une fois par jour, d'où GitHub Actions.

## Fonctionnement

`.github/workflows/cron.yml` contient toutes les `schedule:` (en UTC). À chaque
déclenchement, un step bash mappe `github.event.schedule` → endpoint(s) et fait
un `POST` authentifié (`Authorization: Bearer ${CRON_INTERNAL_TOKEN}`).

Contraintes GitHub Actions :

- Les workflows planifiés ne tournent que sur la **branche par défaut (`main`)**.
- Granularité minimale **5 min** ; les exécutions peuvent être **retardées** en
  charge (pas de garantie temps réel — acceptable pour la publication différée).

## Jobs

| Schedule (UTC) | Endpoint(s)                                            |
| -------------- | ------------------------------------------------------ |
| `*/5 * * * *`  | publish-scheduled                                      |
| `*/10 * * * *` | generate-homelie-audio                                 |
| `0 6 * * *`    | aelf-prefetch                                          |
| `0 3 * * *`    | push-cleanup, account-deletion-execute                 |
| `0 4 * * *`    | notifications-cleanup, account-deletion-expire-pending |
| `30 4 * * *`   | calendar-tokens-cleanup                                |
| `0 9 * * *`    | event-reminders                                        |
| `0 18 * * 3`   | newsletter-compose                                     |
| `0 21 * * 3`   | newsletter-send                                        |
| `0 5 * * 1`    | medias-cleanup                                         |

## Configuration requise

- **Secret** `CRON_INTERNAL_TOKEN` (Repo → Settings → Secrets → Actions) =
  **même valeur** que l'env Vercel `CRON_INTERNAL_TOKEN`.
- **Variable** optionnelle `CRON_SITE_URL` (défaut : URL Vercel de prod) si un
  domaine custom est utilisé.

Rotation du token : régénérer (`openssl rand -hex 32`), mettre à jour l'env
Vercel **et** le secret GitHub, puis redéployer Vercel.

## Tester / déclencher manuellement

GitHub → Actions → « Cron jobs » → **Run workflow** → choisir l'endpoint
(défaut `publish-scheduled`).

Ou en local (avec le token) :

```bash
curl -X POST https://ensemble-paroissiale-nimes.vercel.app/api/cron/publish-scheduled \
  -H "Authorization: Bearer $CRON_INTERNAL_TOKEN"
```

## Ajouter un nouveau cron

1. Créer `app/api/cron/<nom>/route.ts` (export `POST`, `verifyCronToken()` au début).
2. Ajouter la `schedule:` + le mapping dans `.github/workflows/cron.yml`.
3. Documenter ici.
