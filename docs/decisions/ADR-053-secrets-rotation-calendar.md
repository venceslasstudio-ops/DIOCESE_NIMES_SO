# ADR-053 : Calendrier rotation secrets — cadences par criticité

## Contexte

Story 9.4 AC-11 impose un calendrier de rotation des secrets avec scripts d'automatisation.

## Décision

| Secret                                              | Cadence | Justification                                                          |
| --------------------------------------------------- | ------- | ---------------------------------------------------------------------- |
| API keys (Supabase, Resend, Sentry, Cloudflare, S3) | 12 mois | Standard industriel, faible risque si fuite partielle                  |
| DB password                                         | 12 mois | Accès critique, mais rotation rapide possible                          |
| Payload Secret                                      | 24 mois | Invalide toutes les sessions admin — coût élevé                        |
| VAPID keys                                          | 24 mois | Invalide toutes les subscriptions push — coût élevé, comms nécessaires |
| Meili Admin Key                                     | 6 mois  | Accès privilégié à l'index, rotation facile                            |
| Meili Search Key                                    | 12 mois | Accès lecture seule, risque faible                                     |

## Principes

- **No-downtime** : chaque script génère la nouvelle clé avant de l'activer, rollback possible.
- **Automatisation** : ≥ 8 secrets avec script dédié.
- **Reminder** : `scripts/security/schedule-next-rotation.ts` crée une issue GitHub 14 j avant échéance.

## Conséquences

- Positif : réduction du blast radius en cas de fuite.
- Négatif : overhead ops (≈ 1 h / trimestre).

## Alternatives rejetées

- Rotation tous les 3 mois : rejetée, trop disruptive pour les utilisateurs (VAPID, Payload).
- Rotation manuelle sans script : rejetée, risque d'oubli.
