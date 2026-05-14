# ADR-047 : Sentry SaaS vs GlitchTip self-hosted

## Contexte

Story 9.1 requiert un système de monitoring d'erreurs et de performance pour la plateforme communautaire des 5 paroisses.

## Options considérées

| Critère            | Sentry SaaS (Team)                      | GlitchTip self-hosted                          |
| ------------------ | --------------------------------------- | ---------------------------------------------- |
| Coût               | ~ 10 €/mois (50k events, 500 replays)   | Gratuit (OSS) + hébergement ~ 5-10 €/mois      |
| Maintenance        | Zéro (Sentry gère)                      | Upgrades, backups DB, monitoring du monitoring |
| Replay & INP       | Natifs, matures                         | Basiques, moins intégrés                       |
| Écosystème Next.js | SDK v8 officiel, `instrumentation.ts`   | SDK Sentry compatible (pas de next-on-pages)   |
| RGPD / DPA         | DPA disponible, signé en ligne          | À gérer soi-même                               |
| Sourcemaps         | Upload automatique (`withSentryConfig`) | Manuel ou script custom                        |

## Décision

**Sentry SaaS plan Team**

## Justification

1. **Zero maintenance** : l'équipe technique (1 lead + bénévoles) n'a pas de capacité ops pour maintenir un monitoring du monitoring.
2. **Replay natif** : indispensable pour reproduire les bugs sur mobile entrée de gamme sans accès physique.
3. **Écosystème Next.js 15 mature** : SDK v8 + `instrumentation.ts` + `withSentryConfig` pour sourcemaps.
4. **Conformité RGPD** : DPA signé électroniquement (intérêt légitime, 90 j retention).

## Conséquences

- Budget récurrent ~ 10 €/mois (facturé Sentry Inc., US)
- Données de monitoring hébergées aux US (clauses contractuelles types via DPA)
- Dépendance à un fournisseur SaaS (mitigée par le caractère non-critique de la fonction)
