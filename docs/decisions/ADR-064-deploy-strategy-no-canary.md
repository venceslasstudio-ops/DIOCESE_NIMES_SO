# ADR-064 — Strategie de deploiement : direct (pas de canary / blue-green)

| Champ  | Valeur     |
| ------ | ---------- |
| Statut | Accepte    |
| Date   | 2026-05-14 |
| Story  | 9.11       |

---

## Contexte

La plateforme paroisse Nimes Sud-Ouest doit etre deployee en production v1.0.0 apres 9 epics et ~100 stories. La question se pose : faut-il mettre en place une strategie de deploiement avancee (canary, blue-green, traffic splitting) ou un deploiement direct avec monitoring renforce ?

---

## Decision

**Deploiement direct (direct deploy) + monitoring 48 h post-bascule.**

Pas de canary, pas de blue-green, pas de feature flags runtime pour le lancement v1.0.0.

---

## Facteurs

### Trafic

- Trafic estime : < 1000 PV/jour les 30 premiers jours.
- Audience : 5 paroisses (~15 000 paroissiens au total), adoption progressive.

### Stack technique

- Cloudflare Pages : stateless, rollback < 5 min via re-deploy d'un tag precedent.
- Supabase PostgreSQL : PITR 7 jours pour restauration DB si necessaire.
- Meilisearch (Fly.io) : snapshot quotidien, reindexation possible.

### Cout vs benefice

- Cout engineering canary (feature flags + traffic split + monitoring multi-version) >> benefice pour MVP 5 paroisses.
- Complexite operationnelle non justifiee par le volume de trafic.

---

## Consequences

### Positives

- Simplicite : un seul environnement prod, un seul code actif.
- Rollback rapide : re-deploy tag precedent en < 5 min.
- Moins de complexite cognitive pour l'equipe (1 dev principal).
- Pas de dependance a un service de feature flags.

### Negatives

- Pas de gradation de risque : 100% du trafic bascule en une fois.
- Pas de possibilite de tester une feature sur 1% des utilisateurs.
- En cas de bug subtil (non detecte par les smoke tests), tout le trafic est impacte.

### Mitigations

- Pre-flight checklist stricte (47 items, J-1).
- Smoke automatique (5 specs) + smoke manuel (10 points) post-deploy.
- Astreinte dev principal 48 h avec dashboards et alertes.
- Rollback teste en preview J-2.
- PITR Supabase pour restauration DB si migration incompatible.

---

## Alternatives considerees

| Alternative                              | Pour                                  | Contre                                                        | Decision    |
| ---------------------------------------- | ------------------------------------- | ------------------------------------------------------------- | ----------- |
| Canary (Cloudflare Workers + percentage) | Gradation risque                      | Complexite, necessite feature flags, monitoring multi-version | Rejetee     |
| Blue-green (2 envs Cloudflare Pages)     | Rollback instantane                   | Cout double, complexite DNS                                   | Rejetee     |
| Feature flags (LaunchDarkly/Unleash)     | Controle granulaire                   | Cout SaaS, complexite integration, overkill MVP               | Rejetee     |
| Direct + monitoring 48 h (choix retenu)  | Simplicite, cout nul, rollback rapide | Tout le trafic expose en une fois                             | **Retenue** |

---

## Liees

- [production-deploy.md](../runbooks/production-deploy.md)
- [production-rollback.md](../runbooks/production-rollback.md)
- [post-launch-monitoring.md](../runbooks/post-launch-monitoring.md)
- Story 9.11 (bascule production)
