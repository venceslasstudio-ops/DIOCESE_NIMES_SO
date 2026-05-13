# Runbook Ops — Search (Meilisearch)

## Coûts estimés

- Fly.io shared-cpu-1x (512 MB) : ~ 2 €/mois
- Volume persistant 1 GB : ~ 0,15 €/mois
- **Total : ~ 2–3 €/mois**

## Provisioning initial

```bash
cd infrastructure/fly/search
fly launch --no-deploy --name paroisse-nimes-sud-search --region cdg
fly secrets set MEILI_MASTER_KEY=$(openssl rand -hex 32)
fly volumes create meilisearch_data --region cdg --size 1 --app paroisse-nimes-sud-search
fly deploy
```

## Création des tokens

```bash
pnpm tsx scripts/search/init-meilisearch.ts
```

Copier les clés affichées dans :

- `MEILI_SEARCH_KEY` → Cloudflare Pages (public OK, limité à `search`)
- `MEILI_ADMIN_KEY` → Cloudflare Pages (server-only, limité à indexation)
- `MEILI_MASTER_KEY` → **1Password uniquement** (jamais déployée)

## Upgrade version Meilisearch

1. Modifier `infrastructure/fly/search/Dockerfile` (tag image)
2. `fly deploy`
3. Vérifier `fly status` et `pnpm tsx scripts/search/smoke-test.ts`

## Rotation tokens

Recommandé : search key annuellement, admin key tous les 6 mois.

```bash
pnpm tsx scripts/search/rotate-tokens.ts
```

Puis mettre à jour les env vars Cloudflare. Tester. Puis supprimer l'ancien token.

## Backup

- Snapshot automatique : cron Cloudflare quotidien 02h (voir `wrangler.toml`).
- Script : `pnpm tsx scripts/search/backup-meilisearch.ts`
- Retention Supabase Storage : 7 snapshots (rotation manuelle pour l'instant).

## Restore

```bash
# 1. Télécharger le dernier snapshot depuis Supabase Storage
# 2. fly ssh console --app paroisse-nimes-sud-search
# 3. Arrêter Meilisearch (fly scale count 0)
# 4. Copier le snapshot dans /data/snapshots/
# 5. Relancer avec fly scale count 1
# 6. Vérifier avec smoke-test
```

## Que faire si Meilisearch est down ?

1. **Fallback automatique** : l'app bascule sur `SEARCH_PROVIDER=postgres` ou `noop` selon config.
2. **Alerte** : le cron `search-health` loggue un AuditLog après 3 échecs consécutifs.
3. **Restart** : `fly apps restart paroisse-nimes-sud-search`
4. **Escalade** : vérifier le dashboard Fly (CPU, RAM, disk).

## Monitoring

- Fly dashboard : https://fly.io/dashboard/paroisse-nimes-sud-search
- Healthcheck interne : `GET /api/internal/search/health` (auth admin)
- Logs structurés : `search.health.*`, `search.query.*` via Pino
