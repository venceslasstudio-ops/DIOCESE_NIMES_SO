# Headers HTTP de défense en profondeur

> Document produit par story 9.4

## Tableau récapitulatif

| Header                                  | Valeur                                                                                                 | Scope               | Justification                                                     |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------ | ------------------- | ----------------------------------------------------------------- |
| `Strict-Transport-Security`             | `max-age=63072000; includeSubDomains; preload`                                                         | toutes routes HTTPS | HSTS preload list (soumission post-deploy, runbook)               |
| `Content-Security-Policy(-Report-Only)` | cf. `csp-policy.md`                                                                                    | toutes routes HTML  | XSS defense                                                       |
| `Cross-Origin-Opener-Policy`            | `same-origin`                                                                                          | toutes routes       | isolation popup auth                                              |
| `Cross-Origin-Resource-Policy`          | `same-site`                                                                                            | toutes routes       | anti-Spectre                                                      |
| `Cross-Origin-Embedder-Policy`          | `credentialless`                                                                                       | toutes routes       | compat Supabase/Plausible sans CORP côté tiers                    |
| `X-Content-Type-Options`                | `nosniff`                                                                                              | toutes routes       | maintenu depuis middleware de base                                |
| `X-Frame-Options`                       | `DENY`                                                                                                 | toutes routes       | renforcé (admin Payload est sur même origine, pas d'iframe legit) |
| `Referrer-Policy`                       | `strict-origin-when-cross-origin`                                                                      | toutes routes       | maintenu depuis middleware de base                                |
| `Permissions-Policy`                    | `camera=(), microphone=(self), geolocation=(self), payment=(), interest-cohort=(), browsing-topics=()` | toutes routes       | ajout anti-FLoC/Topics                                            |
| `X-DNS-Prefetch-Control`                | `on`                                                                                                   | toutes routes       | perf positive                                                     |
| `Reporting-Endpoints`                   | `csp-endpoint="/api/csp-report"`                                                                       | toutes routes HTML  | activer Reporting API                                             |
| `Origin-Agent-Cluster`                  | `?1`                                                                                                   | toutes routes       | isolation process                                                 |

## Double couche

- **Middleware** (`middleware.ts`) : pose les headers sur toutes les requêtes dynamiques.
- **`next.config.ts`** `headers()` : miroir pour les assets statiques servis sans passer par le middleware.

## Exclusions

- `/api/csp-report` : pas de CSP header (évite boucle de rapports).
- `/api/health` : probes externes, headers minimaux.

## Références

- [CSP Level 3 spec](https://www.w3.org/TR/CSP3/)
- [HSTS preload](https://hstspreload.org/)
- [COOP/COEP explainer](https://web.dev/coop-coep/)
