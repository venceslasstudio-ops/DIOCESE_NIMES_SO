# Sous-traitants et DPA

> Document produit par story 9.4

| Sous-traitant                          | Service                                  | Statut DPA                          | Clause transfert hors UE                                  | Détails                                           |
| -------------------------------------- | ---------------------------------------- | ----------------------------------- | --------------------------------------------------------- | ------------------------------------------------- |
| Supabase (PostgreSQL + Auth + Storage) | Base de données, auth, stockage fichiers | Signé (ToS incluent DPA)            | UE (Irlande / Frankfurt) — pas de transfert               | Hébergement UE, chiffrement au repos              |
| Resend                                 | Email transactionnel + newsletter        | Signé (DPA en ligne)                | US (AWS us-east-1) — **SCC Standard Contractual Clauses** | DPA signé électroniquement                        |
| Plausible                              | Analytics cookie-less                    | Non applicable (pas de PII stockée) | UE (Allemagne / France)                                   | Aucune donnée personnelle identifiante            |
| Sentry                                 | Error tracking + performance             | Signé (DPA en ligne)                | US — **SCC Standard Contractual Clauses**                 | PII scrubbée avant envoi, data residency UE dispo |
| Cloudflare                             | CDN + edge functions + KV                | Signé (ToS entreprise / DPA)        | UE (France) pour Pages, KV global                         | WAF, DDoS protection                              |
| Logtail (Better Stack)                 | Logs structurés                          | Signé (DPA en ligne)                | UE (Irlande)                                              | Aucune IP en clair                                |
| Google / Apple                         | SSO OAuth                                | Signé (OAuth ToS)                   | US — **SCC** via Google Cloud / Apple ID                  | Données minimales (sub, email, nom)               |
| Meilisearch Fly.io                     | Moteur de recherche                      | Non applicable (self-hosted)        | UE (France — Fly.io Paris region)                         | Aucune PII indexée sans consentement              |
| WordPress diocèse                      | Sync événements                          | Accord oral (diocèse)               | UE (France)                                               | Données publiées (titres, extraits)               |

## Notes

- Tout sous-traitant US dispose de clauses contractuelles types (SCC) 2021.
- Aucun transfert vers un pays hors UE sans mécanisme légal adéquat.
- Revue annuelle des DPA lors du renouvellement des contrats.
