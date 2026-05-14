# Runbook — Surveillance Post-Deploy 48 h

> Story 9.11 — Astreinte, dashboards, alertes et verifications quotidiennes J+0 → J+2.

---

## Table des matieres

1. [Astreinte 48 h](#astreinte-48-h)
2. [Dashboards](#dashboards)
3. [Alertes automatisees](#alertes-automatisees)
4. [Checklist quotidienne J+0 → J+2](#checklist-quotidienne-j0--j2)
5. [Test alerte synthetique](#test-alerte-synthetique)
6. [Feedback utilisateurs](#feedback-utilisateurs)
7. [Criteres de sortie](#criteres-de-sortie)

---

## Astreinte 48 h

### Dev principal

- **Identite** : Samy (lead technique, samy@venceslas.studio).
- **Telephone** : publie en interne uniquement (pas dans ce repo public).
- **Email** : priorite haute filtre Gmail.
- **Horaires actifs** : 08h–22h CET J+0, J+1, J+2.
- **Hors horaires** : alertes Sentry/Cloudflare critiques notifient SMS (relay Pushover ou webhook → SMS gateway).

### PO backup

- **Identite** : Cure NDE (backup decisionnel non technique pour rollback).

### Escalade

- Si dev principal indisponible > 2 h en heures actives → contact secondaire (lead diocese IT, contact dans runbook interne).

### Calendrier

- Bloc Google Calendar 48 h + email confirmation pre-bascule.

---

## Dashboards

6 dashboards bookmarkes navigateur dev principal :

| #   | Dashboard            | URL                                       | Metriques                                      | Frequence                   |
| --- | -------------------- | ----------------------------------------- | ---------------------------------------------- | --------------------------- |
| 1   | Sentry               | sentry.io/organizations/.../issues        | errors/min, new issues, regressions            | 30 min (J+0–J+1), 2 h (J+2) |
| 2   | Plausible            | plausible.io/nimes-sud.catholique.fr      | pageviews live, top pages, bounce, conversions | 1 h                         |
| 3   | Cloudflare Analytics | dash.cloudflare.com → Pages → analytics   | req/s, cache hit, 4xx/5xx                      | 1 h                         |
| 4   | Supabase             | supabase.com/project/pwkguejpxaiilzdajlkk | DB CPU, connections, slow queries, storage     | 2 h                         |
| 5   | Fly.io Meilisearch   | fly.io/apps/paroisse-nimes-sud-search     | CPU, RAM, search QPS, p95                      | 4 h                         |
| 6   | UptimeRobot          | uptimerobot.com                           | uptime %, latency probe                        | alertes auto                |

> Capture screenshot de chaque dashboard a T+1h, T+24h, T+48h jointe au launch report.

---

## Alertes automatisees

| Source          | Regle                         | Seuil                 | Canal                           |
| --------------- | ----------------------------- | --------------------- | ------------------------------- |
| Sentry          | New error in release v1.0.0   | 1 occurrence          | Email immediat                  |
| Sentry          | Regression issue              | 1 occurrence          | Email immediat                  |
| Sentry          | Event rate                    | > 10 events / 5 min   | Email + SMS                     |
| Plausible       | Pageview drop vs J-1 baseline | > 30% sur 1h          | Email                           |
| Cloudflare      | 5xx ratio                     | > 1% sur 10 min       | Webhook → email                 |
| Supabase        | DB CPU                        | > 80% sur 5 min       | Email projet                    |
| Supabase        | Connections                   | > 80% pool            | Email projet                    |
| Fly.io          | Health check fail             | 3 consecutifs         | Email Fly                       |
| UptimeRobot     | Downtime                      | 2 probes consecutives | Email + SMS                     |
| Cron Cloudflare | Execution failed              | 1 occurrence          | Email via wrangler logs forward |

---

## Checklist quotidienne J+0 → J+2

> Execute a 08h CET par le dev principal.

### J+0 (mardi soir 17h — 1er check complet)

- [ ] Lighthouse CI vert (1 run `workflow_dispatch`) → perf >= 90, a11y >= 95.
- [ ] 0 issue Sentry P0/P1 ouverte non triagee.
- [ ] Crons executes : newsletter (mardi 08h), expire annonces (03h), push cleanup (04h), search-health (5 min), backup (02h) → AuditLog present.
- [ ] Pageviews Plausible >= projection (>= 50 PV/jour visé).
- [ ] Pas de spike requetes 4xx/5xx anormal Cloudflare.

### J+1 (mercredi 08h)

- [ ] Lighthouse CI vert.
- [ ] 0 issue Sentry P0/P1 ouverte non triagee.
- [ ] Crons executes sans erreur.
- [ ] Backup quotidien J+1 reussi : pg_dump + Storage rclone + Meilisearch snapshot.
- [ ] Volume Meilisearch backups <= 7 snapshots, rotation OK.
- [ ] Pageviews Plausible >= 50/jour.
- [ ] Pas de spike 4xx/5xx.
- [ ] Newsletter paroisse NDE envoyee (mercredi soir).

### J+2 (jeudi 08h)

- [ ] Lighthouse CI vert.
- [ ] 0 issue Sentry P0/P1 ouverte non triagee.
- [ ] Crons executes sans erreur.
- [ ] Backup quotidien J+2 reussi.
- [ ] Pageviews Plausible >= 50/jour.
- [ ] Pas de spike 4xx/5xx.

---

## Test alerte synthetique

A T+1h (ou des que possible apres bascule) :

1. Generer 1 erreur volontaire sandbox (endpoint `/api/health?trigger=test-error`).
2. Verifier email Sentry recu < 2 min.
3. Marquer l'issue comme resolue.

```bash
# Exemple : erreur test volontaire (si endpoint sandbox existe)
curl "https://nimes-sud.catholique.fr/api/health?trigger=test-error"
```

> **IMPORTANT** : Ne pas oublier de revoquer/reparer l'erreur test apres verification.

---

## Feedback utilisateurs

- **Email** `contact@nimes-sud.catholique.fr` consulte quotidiennement (alias → boite dev + cure).
- **Page `/feedback`** consultee quotidiennement.
- **Issues GitHub** label `prod-incident-<date>` creees pour chaque retour utilisateur structurant.
- **Triage rapide** quotidien (15 min) durant 48 h :
  - Bugs cosmétiques → backlog v1.1.
  - Bugs bloquants → hotfix.

---

## Criteres de sortie

**Tous les criteres suivants doivent etre remplis avant fermeture officielle (J+2 18h)** :

| #   | Critere                                                 | Seuil             |
| --- | ------------------------------------------------------- | ----------------- |
| 1   | 0 incident P0/P1 ouvert depuis 24 h                     | —                 |
| 2   | 0 regression Lighthouse > 5 points vs baseline preview  | —                 |
| 3   | Pageviews >= 50/jour                                    | Metrique business |
| 4   | Conversion login >= 5% visiteurs uniques                | Metrique business |
| 5   | Backups J+1 et J+2 verts                                | —                 |
| 6   | Tous les crons ont tourne au moins une fois sans erreur | —                 |
| 7   | Suite Playwright e2e (full) verte sur prod (1 run J+2)  | —                 |

> Si un critere n'est pas rempli → prolongation observation 24 h + post-mortem cible.

---

## Ressources

- [production-deploy.md](production-deploy.md) — runbook deploy
- [production-rollback.md](production-rollback.md) — runbook rollback
- [post-mortem-template.md](post-mortem-template.md) — template incident
