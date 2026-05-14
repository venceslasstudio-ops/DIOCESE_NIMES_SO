# Politique Content-Security-Policy

> Document produit par story 9.4

## Mode de déploiement

- **Phase 1 (actuelle)** : `CSP_MODE=report-only` — violations loggées dans Sentry, pas de blocage.
- **Phase 2 (≥ 14 jours + 0 violation imprévue)** : `CSP_MODE=enforce` — blocage actif.
- **Rollback** : changer la variable d'environnement `CSP_MODE` + redeploy < 5 min.

## Directives

| Directive                   | Valeur                                                                                                                                                            | Justification                                                                                                    |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `default-src`               | `'self'`                                                                                                                                                          | fallback restrictif                                                                                              |
| `script-src`                | `'self' 'nonce-<value>' 'strict-dynamic' https://plausible.io https://browser.sentry-cdn.com https://*.ingest.sentry.io`                                          | strict-dynamic : scripts nonce-hérités peuvent charger d'autres scripts                                          |
| `style-src`                 | `'self' 'unsafe-inline'`                                                                                                                                          | Tailwind/shadcn injectent styles inline via Next.js ; nonce sur `<style>` non praticable avec Next 15 App Router |
| `img-src`                   | `'self' data: blob: https://*.supabase.co https://plausible.io`                                                                                                   | avatars, images paroisse, blob previews                                                                          |
| `font-src`                  | `'self' data:`                                                                                                                                                    | Google Fonts self-hostés + icônes inline                                                                         |
| `connect-src`               | `'self' https://*.supabase.co wss://*.supabase.co https://plausible.io https://*.ingest.sentry.io https://api.aelf.org https://paroisse-nimes-sud-search.fly.dev` | API internes + tiers                                                                                             |
| `media-src`                 | `'self' https://*.supabase.co`                                                                                                                                    | audio homélies                                                                                                   |
| `worker-src`                | `'self'`                                                                                                                                                          | service worker `/sw.js`                                                                                          |
| `manifest-src`              | `'self'`                                                                                                                                                          | PWA manifest                                                                                                     |
| `frame-ancestors`           | `'none'`                                                                                                                                                          | anti-clickjacking ; supplante X-Frame-Options                                                                    |
| `form-action`               | `'self'`                                                                                                                                                          | empêche exfiltration de formulaires                                                                              |
| `base-uri`                  | `'self'`                                                                                                                                                          | empêche injection de `<base>`                                                                                    |
| `object-src`                | `'none'`                                                                                                                                                          | pas de Flash/Java applets                                                                                        |
| `upgrade-insecure-requests` | —                                                                                                                                                                 | upgrade auto HTTP → HTTPS                                                                                        |
| `report-to`                 | `csp-endpoint`                                                                                                                                                    | Reporting API moderne                                                                                            |
| `report-uri`                | `/api/csp-report`                                                                                                                                                 | fallback navigateurs legacy                                                                                      |

## Nonce

- Généré par le middleware à chaque requête : 32 bytes base64url via `crypto.getRandomValues`.
- Injecté dans le header `x-nonce` (lu par les Server Components via `headers()`).
- Jamais caché entre requêtes.

## Future evolution

- Si Next.js expose une API stylesheet nonce → migrer `style-src` vers nonce + `'unsafe-inline'` retiré.
- Si nouvel hôte tiers → l'ajouter dans `lib/security/csp.ts` + documenter la justification.
