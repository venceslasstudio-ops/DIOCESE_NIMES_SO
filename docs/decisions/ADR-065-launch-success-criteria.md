# ADR-065 — Criteres de succes du lancement v1.0.0

| Champ  | Valeur     |
| ------ | ---------- |
| Statut | Accepte    |
| Date   | 2026-05-14 |
| Story  | 9.11       |

---

## Contexte

Comment definir objectivement que le lancement v1.0.0 de la plateforme paroisse est un succes ? Quels sont les seuils quantitatifs et les durees d'observation a respecter avant de clore officiellement Epic 9 et le projet v1.0.0 ?

---

## Decision

5 criteres de sortie doivent etre remplis a J+2 18h. Duree d'observation : 48 h.

---

## Criteres de sortie (tous obligatoires)

| #   | Critere                                                | Seuil         | Source de verite                               |
| --- | ------------------------------------------------------ | ------------- | ---------------------------------------------- |
| 1   | 0 incident P0/P1 ouvert depuis 24 h                    | 0             | Sentry + GitHub issues label `prod-incident-*` |
| 2   | 0 regression Lighthouse > 5 points vs baseline preview | +/- 5 pts max | Lighthouse CI (workflow)                       |
| 3   | Pageviews >= 50/jour                                   | >= 50/jour    | Plausible dashboard                            |
| 4   | Conversion login >= 5% visiteurs uniques               | >= 5%         | Plausible goals                                |
| 5   | Backups J+1 et J+2 verts                               | Succes        | GitHub Actions + AuditLog                      |
| 6   | Tous les crons ont tourne sans erreur                  | 0 echec       | Cloudflare cron logs + AuditLog                |
| 7   | Suite e2e full verte sur prod                          | 0 echec       | GitHub Actions e2e-full.yml                    |

---

## Duree d'observation : 48 h

### Pourquoi 48 h et pas 7 jours ?

1. Premiers retours utilisateurs concentres J+0 dimanche apres messe annoncee.
2. Crons hebdomadaires (newsletter mardi) couvrent au moins 1 cycle complet.
3. Au-dela de 48 h, alertes automatisees suffisent (Sentry/UptimeRobot).
4. Astreinte dev principale soutenable sur 48 h, pas 7 jours.

---

## Seuils de performance

| Metrique          | Seuil J-Day | Seuil J+1 | Seuil J+2 |
| ----------------- | ----------- | --------- | --------- |
| TTFB home         | <= 200 ms   | <= 200 ms | <= 200 ms |
| LCP home mobile   | <= 2.5 s    | <= 2.5 s  | <= 2.5 s  |
| Lighthouse perf   | >= 90       | >= 90     | >= 90     |
| Lighthouse a11y   | >= 95       | >= 95     | >= 95     |
| API endpoints p95 | <= 500 ms   | <= 500 ms | <= 500 ms |
| Search p95        | <= 200 ms   | <= 200 ms | <= 200 ms |

---

## Consequences

### Positives

- Objectivite : des seuils chiffrs, pas d'appreciation subjective.
- Traçabilite : chaque critere est verifiable via un outil ou un log.
- Decidabilite : si un critere n'est pas rempli, la decision de prolongation est automatique.

### Negatives

- Pression sur le dev principal pendant 48 h.
- Risque de declencher une prolongation pour un critere mineur (ex : 48 PV au lieu de 50).

### Mitigations

- Critere pageviews : si 40-50 PV, decision PO + dev (marge de 20%).
- Critere conversion login : si 4-5%, decision avec contexte (jour ouvre vs WE).

---

## Liees

- [production-deploy.md](../runbooks/production-deploy.md)
- [post-launch-monitoring.md](../runbooks/post-launch-monitoring.md)
- Story 9.11 (bascule production)
