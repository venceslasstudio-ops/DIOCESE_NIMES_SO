# Provisioning Meilisearch sur Fly.io

## Création initiale

```bash
# 1. Se placer dans ce dossier
cd infrastructure/fly/search

# 2. Créer l'app (ne pas copier la config fly.toml — elle est déjà là)
fly launch --no-deploy --name paroisse-nimes-sud-search --region cdg

# 3. Générer et stocker le master key (NE JAMAIS la commiter)
fly secrets set MEILI_MASTER_KEY=$(openssl rand -hex 32)

# 4. Créer le volume persistant
fly volumes create meilisearch_data --region cdg --size 1 --app paroisse-nimes-sud-search

# 5. Déployer
fly deploy

# 6. Vérifier healthcheck
fly status
```

## Post-déploiement

```bash
# Créer les tokens search-only et admin
pnpm tsx ../../../scripts/search/init-meilisearch.ts
```

## Upgrade version

1. Modifier `Dockerfile` : changer le tag `v1.10` → `v1.11` (par exemple).
2. `fly deploy`
3. Vérifier healthcheck.
