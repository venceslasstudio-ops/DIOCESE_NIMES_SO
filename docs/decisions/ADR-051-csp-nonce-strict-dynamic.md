# ADR-051 : CSP nonce strict-dynamic + style-src unsafe-inline justifié

## Contexte

Story 9.4 impose une CSP stricte. Le débat porte sur :

1. Comment autoriser les scripts inline (Plausible, Sentry, JSON-LD, anti-flash) sans `unsafe-inline`.
2. Comment gérer les styles inline injectés par Tailwind + Next.js.

## Décision

- **script-src** : `'nonce-<value>' 'strict-dynamic'` + hosts tiers allowlistés.
  - `strict-dynamic` permet aux scripts nonce-hérités de charger d'autres scripts sans les allowlister explicitement.
- **style-src** : `'self' 'unsafe-inline'` (justifié).
  - Next.js 15 App Router n'expose pas d'API pour injecter un nonce sur les `<style>` tags inline générés par le framework.
  - Tailwind/shadcn utilisent des styles inline pour le theming dynamique.
  - Risque XSS via style est faible (pas d'exécution JS).

## Conséquences

- Positif : grade A+ sur SecurityHeaders.com, csp-evaluator vert.
- Négatif : `'unsafe-inline'` sur style-src est un finding "informational" sur csp-evaluator, acceptable.
- Réversible : si Next.js expose une API stylesheet nonce à l'avenir, on migrera.

## Alternatives rejetées

- `unsafe-inline` sur script-src : rejeté, trop permissif.
- Hash SHA-256 par script : rejeté, maintenance lourde (scripts dynamiques).
