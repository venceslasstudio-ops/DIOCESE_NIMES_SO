# Runbook — Campagnes de donations

## Symptômes et diagnostics

### Badge « Dernière mise à jour il y a plus de 24 h » sur /dons

1. Vérifier l'état de la dernière sync :
   ```bash
   pnpm payload:migrate:status  # vérifier que la migration est appliquée
   ```
2. Consulter les logs Cloudflare / Logtail pour `campagnes.sync.error`.
3. Tester la source directement :
   - Mode API : `curl -H "User-Agent: ParoissesNimesSudBot/1.0" $DIOCESE_CAMPAGNES_API_URL`
   - Mode Scraping : `curl -H "User-Agent: ParoissesNimesSudBot/1.0" $DIOCESE_CAMPAGNES_SCRAPING_URL`

### Sync échoue depuis > 48 h

1. **Check source** : le site diocèse est-il en ligne ?
2. **Check sélecteurs** (mode scraping) : la structure HTML a-t-elle changé ?
3. **Check env vars** :
   - `DIOCESE_CAMPAGNES_PROVIDER_MODE`
   - `DIOCESE_CAMPAGNES_API_URL` ou `DIOCESE_CAMPAGNES_SCRAPING_URL`
   - `CRON_INTERNAL_TOKEN` (si 401 sur le cron)
4. **Forcer une sync manuelle** depuis `/admin/custom/campagnes`.
5. Si le site diocèse demande l'arrêt du scraping : passer en `noop`.

## Actions manuelles

### Ajouter une campagne d'urgence manuellement

Le cache est **lecture publique / écriture système uniquement**. On ne crée pas manuellement dans Payload. Pour forcer l'apparition d'une campagne :

1. Créer un fichier JSON temporaire avec les champs requis.
2. Utiliser l'API admin `POST /api/admin/campagnes/sync` après avoir configuré temporairement le provider sur une URL locale contenant la campagne.
3. Ou, pour une désactivation manuelle : bouton « Désactiver » sur `/admin/custom/campagnes`.

### Changer le mode source

```bash
# En local (wrangler dev)
wrangler vars put DIOCESE_CAMPAGNES_PROVIDER_MODE api
# En production
wrangler vars put DIOCESE_CAMPAGNES_PROVIDER_MODE api --env production
```

### Désactiver complètement le pull

```bash
wrangler vars put DIOCESE_CAMPAGNES_PROVIDER_MODE noop --env production
```

## Monitoring

| Métrique                     | Seuil d'alerte         |
| ---------------------------- | ---------------------- |
| `campagnes.sync.error`       | > 2 échecs consécutifs |
| `campagnes.sync.source-down` | > 48 h sans succès     |
| `campagnes.sync.durationMs`  | > 8 000 ms (p95)       |
