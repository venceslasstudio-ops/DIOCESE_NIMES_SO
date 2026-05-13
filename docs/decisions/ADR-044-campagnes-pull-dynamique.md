# ADR-044 : Pull dynamique des campagnes de donations — Provider abstraction + cache local

## Contexte

La page `/dons` doit afficher les campagnes de donations actuellement promues par le diocèse (collectes, denier, urgences). Ces campagnes sont publiées sur la plateforme externe `donnons-gard-catholique.fr`. L'équipe paroissiale ne doit pas avoir à dupliquer manuellement chaque campagne dans Payload.

## Décision

**Pattern Adapter + Cache local**

- Une abstraction `CampagnesProvider` (interface unique) avec trois implémentations : `ApiProvider`, `ScrapingProvider`, `NoopProvider`.
- Un service `syncCampagnes()` qui fait le diff entre la source externe et le cache local (`CampagnesDonationsCache`).
- Un cron toutes les heures (HH:13) qui déclenche la sync.
- Si la source est down → le cache existant reste affiché + badge stale.

## Alternatives considérées

| Alternative                           | Pour                                                         | Contre                                         | Verdict           |
| ------------------------------------- | ------------------------------------------------------------ | ---------------------------------------------- | ----------------- |
| **A. Push webhook** depuis le diocèse | Instantané, pas de polling                                   | Le diocèse n'a pas d'API webhook pour ça       | ❌ Non réalisable |
| **B. iframe embed**                   | Ultra simple                                                 | Mauvaise UX, pas responsive, tracking tiers    | ❌ Rejeté         |
| **C. RSS/Atom feed**                  | Standard WordPress                                           | Le diocèse n'expose pas de feed campagnes      | ❌ Non disponible |
| **D. Manual entry dans Payload**      | Contrôle total                                               | Charge éditoriale récurrente, oubli, désynchro | ❌ Rejeté         |
| **E. Adapter + cache (choix retenu)** | Dégradation gracieuse, contrôle UX, pas de charge éditoriale | Complexité technique mineure                   | ✅ Retenu         |

## Conséquences

- **Positives** : contenu toujours frais sans intervention humaine ; page `/dons` ne casse jamais.
- **Négatives** : dépendance à la structure externe (API ou HTML) ; nécessite une maintenance des sélecteurs CSS si scraping.

## État

- **Décision** : Acceptée
- **Date** : 2026-05-12
- **Impact** : Epic 8 (Story 8.6)
