# Launch Report — Paroisse Nimes Sud-Ouest v1.0.0

> Genere J+2 apres la bascule production.

---

## Metadata

| Champ                      | Valeur |
| -------------------------- | ------ |
| Date bascule               |        |
| Heure bascule              |        |
| Release tag                | v1.0.0 |
| Duree totale (T-30 → T+40) |        |
| Dev principal              |        |
| PO (cure NDE)              |        |

---

## Timeline

| Etape                  | Horaire | Statut | Notes |
| ---------------------- | ------- | ------ | ----- |
| Backup pre-deploy      |         |        |       |
| Tag v1.0.0             |         |        |       |
| Trigger production.yml |         |        |       |
| Build termine          |         |        |       |
| Deploy actif           |         |        |       |
| Smoke automatique      |         |        |       |
| Smoke manuel           |         |        |       |
| Maintenance mode OFF   |         |        |       |
| Crons confirms         |         |        |       |
| Sentry events          |         |        |       |
| Plausible pageviews    |         |        |       |
| AuditLog completed     |         |        |       |
| Email stakeholders     |         |        |       |

---

## Metriques 48 h

### Trafic (Plausible)

| Periode | Pageviews | Visiteurs uniques | Bounce rate |
| ------- | --------- | ----------------- | ----------- |
| J+0     |           |                   |             |
| J+1     |           |                   |             |
| J+2     |           |                   |             |

### Performance (Lighthouse CI)

| Periode | Perf | A11y | SEO | Best Practices |
| ------- | ---- | ---- | --- | -------------- |
| J+1     |      |      |     |                |
| J+2     |      |      |     |                |

### Erreurs (Sentry)

| Periode | Errors | New issues | Regressions |
| ------- | ------ | ---------- | ----------- |
| J+0     |        |            |             |
| J+1     |        |            |             |
| J+2     |        |            |             |

### Uptime (UptimeRobot / Cloudflare)

| Periode | Uptime % | Latency moyenne |
| ------- | -------- | --------------- |
| J+0–J+2 |          |                 |

---

## Incidents

| #   | Date/Heure | Severite | Description | Resolution | Duree |
| --- | ---------- | -------- | ----------- | ---------- | ----- |
|     |            |          |             |            |       |

---

## Retours utilisateurs

| #   | Date | Source | Retour | Action |
| --- | ---- | ------ | ------ | ------ |
|     |      |        |        |        |

---

## Criteres de sortie observation

| #   | Critere                             | Statut J+2 |
| --- | ----------------------------------- | ---------- |
| 1   | 0 incident P0/P1 ouvert depuis 24 h | [ ]        |
| 2   | 0 regression Lighthouse > 5 points  | [ ]        |
| 3   | Pageviews >= 50/jour                | [ ]        |
| 4   | Conversion login >= 5%              | [ ]        |
| 5   | Backups J+1 et J+2 verts            | [ ]        |
| 6   | Crons sans erreur                   | [ ]        |
| 7   | Suite e2e full verte                | [ ]        |

**Decision observation** : [ ] Fermee / [ ] Prolongee 24 h

---

## Captures

- [ ] Dashboards T+1h (6 screenshots)
- [ ] Dashboards T+24h (6 screenshots)
- [ ] Dashboards T+48h (6 screenshots)
- [ ] Timeline test rollback J-2
- [ ] Output smoke automatique
- [ ] AuditLog query deploy.\*

---

## Prochaines etapes

| #   | Etape                    | Echeance | Owner |
| --- | ------------------------ | -------- | ----- |
| 1   | Backlog v1.1             |          |       |
| 2   | Epic 10 (si defini)      |          |       |
| 3   | Newsletter paroisse NDE  |          |       |
| 4   | Annonce diocese          |          |       |
| 5   | Annonce homelie dimanche |          |       |

---

## Signatures

| Role          | Nom | Date | Signature |
| ------------- | --- | ---- | --------- |
| Dev principal |     |      |           |
| PO (cure NDE) |     |      |           |
