# ADR-041 : Synchronisation WordPress — Push depuis Payload (vs Pull)

## Statut

Accepté — Story 8.4

## Contexte

Le diocèse souhaite que chaque contenu publié sur la plateforme paroissiale (`nimes-sud.catholique.fr`) soit automatiquement propagé vers le site WordPress du diocèse (`nimes-catholique.fr`).

Deux approches possibles :

1. **Push** : Payload pousse vers WP à chaque publication (trigger par hook `afterChange`)
2. **Pull** : WP récupère périodiquement les contenus depuis Payload (polling ou webhook)

## Décision

**Push** (Payload → WordPress) via l'API REST WP.

## Justification

| Critère          | Push                                       | Pull                                   |
| ---------------- | ------------------------------------------ | -------------------------------------- |
| Latence          | Immédiate (hook afterChange)               | Polling : latence égale à l'intervalle |
| Source de vérité | Unique = Payload                           | Duale (Payload + WP)                   |
| Audit            | Chaque tentative loggée dans `WpSyncQueue` | Plus difficile à tracer                |
| Complexité       | `fetch` natif + provider abstraction       | Nécessite webhook côté WP ou polling   |
| Dépendances      | Aucune côté WP (REST API native)           | Plugin webhook ou cron côté WP         |
| Rollback         | Facile (retry + resync manuel)             | Plus complexe                          |

## Conséquences

- Payload est la source unique de vérité pour les contenus paroissiaux.
- WP ne doit pas modifier les posts poussés (sinon risque d'écrasement au prochain update).
- Un backlink canonique obligatoire est ajouté à chaque contenu pour indiquer la source.
- Si WP devient source pour certains contenus, une future story `wp-sync-inverse` sera nécessaire.

## Alternatives envisagées

- **Pull avec webhook WP → Payload** : rejeté car implique configuration côté WP (plugin, URL webhook, sécurité).
- **RSS/Atom feed** : rejeté car pas de support natif pour les updates ou suppressions.

## Références

- Story 8.4 : Synchronisation WordPress
- `docs/architecture/wp-sync.md`
