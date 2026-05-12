# ADR-034 : Pourquoi JSON-LD inline et pas en endpoint séparé

## Contexte

Googlebot (et la plupart des crawlers SEO) parse le HTML rendu pour extraire les données structurées Schema.org. Deux options s'offraient à nous :

1. **JSON-LD inline** dans un `<script type="application/ld+json">` dans le HTML
2. **Endpoint séparé** (`/api/schema-org?type=...&id=...`) servi via `link rel="alternate" type="application/ld+json"`

## Décision

Option 1 : JSON-LD inline dans chaque page.

## Rationale

- **Google recommande l'inline** dans ses guidelines officielles ; l'endpoint séparé est supporté mais moins testé en production.
- **Simplicité** : pas de route API supplémentaire, pas de coordination entre le HTML et l'endpoint.
- **Performance** : le JSON-LD pèse < 3 kB par page (moyenne), 8 kB max. Pas de requête HTTP additionnelle.
- **SSR garanti** : les server components Next.js injectent le script directement dans le HTML initial.

## Conséquences

- Le HTML des pages publiques est légèrement plus gros (+1–3 kB).
- Le cache de page (CDN/edge) inclut le JSON-LD, ce qui est souhaitable (cohérence entre crawler et utilisateur).
