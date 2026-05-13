# Setup — Cron triggers Cloudflare

## Prérequis

- Compte Cloudflare avec Workers/Pages configurés.
- `wrangler` CLI installé et authentifié.
- Variables d'environnement configurées dans `wrangler.toml`.

## Cron triggers actifs

| Schedule      | Handler                                    | Description                              |
| ------------- | ------------------------------------------ | ---------------------------------------- |
| `*/5 * * * *` | `app/api/cron/search-health/route.ts`      | Healthcheck Meilisearch                  |
| `0 2 * * *`   | `app/api/cron/backup-meilisearch/route.ts` | Backup index Meilisearch                 |
| `0 6 * * 1`   | `app/api/cron/feuille/route.ts`            | Feuille paroissiale — nouvelle semaine   |
| `0 3 * * *`   | `app/api/cron/feuille/route.ts`            | Feuille paroissiale — fallback quotidien |

## Déploiement des crons

Les triggers sont déclarés dans `wrangler.toml` :

```toml
[[triggers]]
crons = [
  "*/5 * * * *",
  "0 2 * * *",
  "0 6 * * 1",
  "0 3 * * *",
]
```

Déployer :

```bash
# Preview (push sur branche)
pnpx wrangler@latest pages deploy

# Production (push sur main)
pnpx wrangler@latest pages deploy --env production
```

**Note** : Cloudflare Pages n'active les cron triggers qu'en production (pas en preview).

## Authentification

Toutes les routes cron vérifient le header `Authorization: Bearer ${CRON_INTERNAL_TOKEN}`.

```bash
# Test local
curl -X POST http://localhost:3000/api/cron/feuille \
  -H "Authorization: Bearer $CRON_INTERNAL_TOKEN"
```

## Monitoring

- Les erreurs sont loggées via Pino → Logtail.
- Les échecs de régénération écrivent un audit log `feuille.regenerated` (si succès) ou `feuille.regenerate.error` (si échec).
- Le statut de chaque cron est visible dans le dashboard Cloudflare (Workers & Pages > Triggers).

## Ajouter un nouveau cron

1. Créer `app/api/cron/<nom>/route.ts` (export `POST`).
2. Appeler `verifyCronToken()` au début.
3. Ajouter la schedule dans `wrangler.toml [[triggers]] crons`.
4. Documenter ici.
