# Runbook — Rollback Production

> Story 9.11 — Plan de rollback teste et documente pour la bascule v1.0.0.
> Objectif : revenir a un etat stable en < 15 min en cas d'incident critique.

---

## Table des matieres

1. [Triggers de rollback](#triggers-de-rollback)
2. [Procedure rollback (<= 15 min)](#procedure-rollback--15-min)
3. [Test rollback en preview (J-2)](#test-rollback-en-preview-j-2)
4. [Post-rollback verification](#post-rollback-verification)
5. [Post-mortem](#post-mortem)

---

## Triggers de rollback

Un seul trigger suffit pour declencher la procedure.

| Trigger                  | Mesure                          | Seuil                  | Source                        |
| ------------------------ | ------------------------------- | ---------------------- | ----------------------------- |
| Smoke prod fail          | Echec workflow `smoke-prod.yml` | Toute spec rouge       | GitHub Actions                |
| Erreurs Sentry critiques | Events `level=error`            | > 5/min sur 5 min      | Sentry alert                  |
| 500 endpoint             | Ratio 5xx                       | > 1% trafic sur 10 min | Cloudflare Analytics          |
| DB indisponible          | Connections echouent            | > 30 s consecutives    | Supabase status + cron health |
| Page accueil down        | Uptime probe                    | 3 echecs consecutifs   | UptimeRobot                   |

---

## Procedure rollback (<= 15 min)

### 1. Decision (0-2 min)

- Dev principal valide le trigger + alerte PO (telephone).
- Decision verbale puis ecrite (Slack/email).

### 2. AuditLog (1 min)

Ecrire l'event `deploy.rollback-triggered` avec raison + metriques.

```bash
# Via API AuditLog ou directement en base
psql "$DATABASE_URL_MIGRATE" -c "
  INSERT INTO audit_logs (event, metadata, created_at)
  VALUES ('deploy.rollback-triggered', '{\"reason\":\"SMOKE_FAIL\",\"trigger\":\"...\"}'::jsonb, NOW());
"
```

### 3. GitHub release rollback (1 min)

Identifier le dernier tag stable (`v0.x.y`).

```bash
# Lister les tags recents par date
git tag --sort=-creatordate | head -5
```

### 4. Workflow rollback (2-10 min)

Declencher `.github/workflows/rollback.yml` avec le tag cible.

```bash
gh workflow run rollback.yml \
  -f release_tag=v0.9.0 \
  -f confirm=YES_ROLLBACK_PROD
```

Le workflow :

1. Guard : verifie `confirm=YES_ROLLBACK_PROD`
2. Checkout du tag cible
3. Build `pnpm build:cf`
4. Deploy Cloudflare Pages via `wrangler pages deploy`
5. Smoke test `/api/health`

### 5. DB compatibility (si necessaire)

Si la migration prod est incompatible avec l'ancien code :

1. Restaurer PITR Supabase a T-1h (voir [backup-restore.md](backup-restore.md)).
2. Risque : perte de donnees < 1h documente.
3. Procedure detaillee dans [backup-restore.md](backup-restore.md).

### 6. DNS rollback (rare)

Si bascule DNS de l'heure :

- Restaurer CNAME ancien WP diocese.
- Delai TTL : 300 s.

> **Note** : DNS est stable depuis J-7, ce cas est peu probable.

### 7. Communication immediate (2 min)

- Email stakeholders : « Incident en cours, sous correction, ETA 30 min. »
- Page statut (optionnel).

### 8. Verification post-rollback (5 min)

Smoke manuel 5 points rapides :

| #   | Test       | Criteres                                               |
| --- | ---------- | ------------------------------------------------------ |
| 1   | Home       | https://nimes-sud.catholique.fr charge, navbar visible |
| 2   | Login      | Page /connexion affiche formulaire                     |
| 3   | Feed       | /notre-dame-des-enfants/annonces repond 200            |
| 4   | Calendrier | /communaute/calendrier charge                          |
| 5   | Recherche  | /recherche?q=test repond < 500 ms                      |

---

## Test rollback en preview (J-2)

### Objectif

Valider que la procedure rollback fonctionne en <= 15 min.

### Etapes

1. **Deploy v0.9** sur preview (tag existant stable).
2. **Tag v1.0.0-test** sur le commit courant.
3. **Deploy v1.0.0-test** sur preview.
4. **Simuler smoke fail** : modifier une spec pour qu'elle echoue.
5. **Trigger rollback** vers v0.9.
6. **Verifier** v0.9 actif en <= 15 min.
7. **Capture** timeline + screenshots.

### Commandes

```bash
# 1. Deploy v0.9 (deja deploye normalement)
# 2. Tag test
git tag -a v1.0.0-test -m "Test rollback preview"
git push origin v1.0.0-test

# 3. Trigger deploy test
gh workflow run production.yml -f confirm=YES_DEPLOY_PROD -f release_tag=v1.0.0-test

# 4. Simuler echec (modification temporaire d'une spec smoke)

# 5. Trigger rollback
gh workflow run rollback.yml -f release_tag=v0.9.0 -f confirm=YES_ROLLBACK_PROD

# 6. Verifier
# Attendre le workflow rollback + verifier l'URL preview
```

---

## Post-mortem

Tout rollback doit declencher un post-mortem sous 48 h.

Template : [post-mortem-template.md](post-mortem-template.md)

Elements requis :

1. Timeline des evenements (minute par minute).
2. Root cause analysis (5 Whys).
3. Pourquoi les tests/CI n'ont pas attrape le bug.
4. Action items preventifs (owner + deadline).

---

## Ressources

- [production-deploy.md](production-deploy.md) — runbook deploy complet
- [backup-restore.md](backup-restore.md) — strategie backup/restore
- [cicd.md](cicd.md) — architecture pipeline
- Cloudflare Pages rollback : https://developers.cloudflare.com/pages/configuration/rollbacks/
