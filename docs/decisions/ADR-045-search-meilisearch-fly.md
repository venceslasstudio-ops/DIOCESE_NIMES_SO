# ADR-045 : Search — Meilisearch self-hosted Fly.io vs Algolia/Typesense cloud

## Contexte

Le projet a besoin d'une recherche full-text rapide (< 100 ms), tolérante aux fautes, filtrable, avec ranking pertinent, pour ~ 5 paroisses (volume de documents estimé < 10 000).

## Options considérées

| Solution                       | Coût                                          | Typo tolerance | Ops     | Souveraineté        |
| ------------------------------ | --------------------------------------------- | -------------- | ------- | ------------------- |
| Algolia (cloud)                | ~ 1 €/mois (search free tier) puis ~ 7 €/mois | Excellente     | Faible  | Faible (données US) |
| Typesense (cloud)              | ~ 15 €/mois                                   | Excellente     | Faible  | Moyenne             |
| Elasticsearch (self-hosted)    | ~ 5 €/mois                                    | Bonne          | Élevée  | Forte               |
| Meilisearch (self-hosted Fly)  | ~ 2–3 €/mois                                  | Excellente     | Moyenne | Forte               |
| PostgreSQL tsvector uniquement | 0 €                                           | Limitée        | Nulle   | Forte               |

## Décision

**Meilisearch self-hosted sur Fly.io** (région `cdg`, Paris).

## Justification

- **Coût** : ~ 2–3 €/mois pour un besoin modeste (5 paroisses).
- **Typo tolerance** : meilleure que PostgreSQL tsvector sans configuration complexe.
- **DX** : SDK JavaScript mature, API REST simple.
- **Souveraineté** : données hébergées en Europe (Paris), pas de vendor lock-in cloud.
- **Fallback** : PostgreSQL tsvector comme fallback en cas d'indisponibilité (coût 0).

## Inconvénients acceptés

- Ops légère (upgrade, backup, rotation tokens) — couvert par runbook.
- Pas de HA natif (single-node) — acceptable pour le volume.

## Conséquences

- Un runbook ops est nécessaire (`docs/ops/search-runbook.md`).
- Une abstraction `SearchProvider` est requise pour éviter le lock-in.
