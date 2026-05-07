# Rollback — Runbook

> Comment revenir à un état antérieur si un déploiement prod casse.
> Story 1.13.

## Diagnostic d'urgence (5 premières minutes)

1. **Smoke test échoue** ? `curl https://nimes-sud.catholique.fr/api/health`
2. **5xx sur le site** ? Dashboard Cloudflare Pages → Deployments → consulter les logs du déploiement courant
3. **Migration partiellement appliquée** ? Supabase Dashboard → Database → Migrations
4. **Erreur côté client** ? Sentry (story 9.1) ou console navigateur

## Décisions selon le type de panne

### Cas A — Le code est cassé, la DB est saine

**Action :** rollback Cloudflare Pages au déploiement précédent.

```bash
# Lister les déploiements récents
wrangler pages deployment list --project-name=paroisse-nimes-sud-ouest

# Promouvoir un déploiement antérieur en production
wrangler pages deployment rollback <DEPLOYMENT_ID> --project-name=paroisse-nimes-sud-ouest
```

Ou via Dashboard Cloudflare → Pages → projet → Deployments → cliquer sur un déploiement précédent → "Rollback to this deployment".

⚠️ Ce rollback **ne touche pas la DB**. Si une migration a été appliquée par le déploiement courant, elle reste appliquée.

### Cas B — La migration a cassé la DB

**Étapes :**

1. Geler les écritures :
   - Désactiver le runtime Workers en mettant le projet Cloudflare Pages en mode "Paused" (Dashboard → Settings)
2. Restaurer depuis snapshot Supabase :
   - Supabase Dashboard → Database → Backups
   - Choisir le PITR (Point In Time Recovery) juste avant la migration cassée
   - Cliquer "Restore"
3. Annuler la migration côté Payload :
   ```bash
   # Annuler la dernière migration
   pnpm payload migrate:down
   # Vérifier
   pnpm payload migrate:status
   ```
4. Si Payload a déjà persisté la migration mais qu'elle est buggée, créer une migration corrective :
   ```bash
   pnpm payload migrate:create fix-rollback-issue
   ```
5. Redéployer la version qui correspond à l'état actuel de la DB

### Cas C — Code OK mais une intégration externe a cassé

(Resend down, AELF en panne, Supabase Auth down, etc.)

→ Activer un fallback / message dégradé. Pas de rollback nécessaire.

## Procédure : forcer un déploiement d'un tag antérieur

Si le rollback Cloudflare ne suffit pas (cas où `wrangler` lui-même est cassé) :

```bash
# Identifier le dernier tag stable
git tag --sort=-creatordate | head -10

# Re-tag d'un commit antérieur stable
git checkout v0.1.4
git tag v0.1.6  # numéro plus haut que le tag cassé v0.1.5
git push origin v0.1.6

# Ce nouveau tag déclenche production.yml et redéploie l'ancien code
```

## Tests de bonne santé après rollback

```bash
# Smoke prod
curl -fsS https://nimes-sud.catholique.fr/api/health

# Login admin
# → ouvrir https://nimes-sud.catholique.fr/admin et tester un login

# Lecture publique
curl -fsS https://nimes-sud.catholique.fr/

# Vérifier que les feuille paroissiales se génèrent (story 8.1)
```

## Postmortem

Tout rollback doit déclencher un postmortem (template dans `_bmad-output/postmortems/`) sous 48h :

1. Timeline des événements
2. Root cause analysis
3. Pourquoi les tests/CI n'ont pas attrapé le bug
4. Action items préventifs

## Ressources

- Cloudflare Pages rollback : https://developers.cloudflare.com/pages/configuration/rollbacks/
- Supabase PITR : https://supabase.com/docs/guides/platform/backups
- Payload migrations : https://payloadcms.com/docs/database/migrations
- [cicd.md](cicd.md) : architecture pipeline
- [secrets.md](secrets.md) : inventaire secrets
