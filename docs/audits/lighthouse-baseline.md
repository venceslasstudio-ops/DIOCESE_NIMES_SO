# Lighthouse Baseline Audit

## Objectif

Documenter les résultats baseline et post-remediation de l'audit Lighthouse mobile sur 8 URLs critiques de la PWA `nimes-sud.catholique.fr`.

## URLs auditées

| #   | URL                      | Description                    |
| --- | ------------------------ | ------------------------------ |
| 1   | `/`                      | Accueil (hero + feed annonces) |
| 2   | `/prier`                 | Hub Prier (évangile du jour)   |
| 3   | `/prier/homelies`        | Liste des homélies             |
| 4   | `/prier/intentions`      | Intentions de prière           |
| 5   | `/communaute/calendrier` | Calendrier paroissial          |
| 6   | `/communaute/annonces`   | Fil d'annonces                 |
| 7   | `/dons`                  | Page donations                 |
| 8   | `/demarches`             | Hub démarches catholiques      |

## Scoreboard — Baseline (avant remediation)

| URL                      | Perf | A11y | BP  | SEO | LCP | CLS | TBT |
| ------------------------ | ---- | ---- | --- | --- | --- | --- | --- |
| `/`                      | —    | —    | —   | —   | —   | —   | —   |
| `/prier`                 | —    | —    | —   | —   | —   | —   | —   |
| `/prier/homelies`        | —    | —    | —   | —   | —   | —   | —   |
| `/prier/intentions`      | —    | —    | —   | —   | —   | —   | —   |
| `/communaute/calendrier` | —    | —    | —   | —   | —   | —   | —   |
| `/communaute/annonces`   | —    | —    | —   | —   | —   | —   | —   |
| `/dons`                  | —    | —    | —   | —   | —   | —   | —   |
| `/demarches`             | —    | —    | —   | —   | —   | —   | —   |

_Note : Les scores baseline seront remplis après le premier run complet de Lighthouse CI sur `main`._

## Scoreboard — Post-remediation

| URL                      | Perf | A11y | BP  | SEO | LCP | CLS | TBT |
| ------------------------ | ---- | ---- | --- | --- | --- | --- | --- |
| `/`                      | —    | —    | —   | —   | —   | —   | —   |
| `/prier`                 | —    | —    | —   | —   | —   | —   | —   |
| `/prier/homelies`        | —    | —    | —   | —   | —   | —   | —   |
| `/prier/intentions`      | —    | —    | —   | —   | —   | —   | —   |
| `/communaute/calendrier` | —    | —    | —   | —   | —   | —   | —   |
| `/communaute/annonces`   | —    | —    | —   | —   | —   | —   | —   |
| `/dons`                  | —    | —    | —   | —   | —   | —   | —   |
| `/demarches`             | —    | —    | —   | —   | —   | —   | —   |

## Actions correctives appliquées

### LCP (Largest Contentful Paint)

- [x] `next.config.ts` : activation formats AVIF + WebP
- [x] Images hero avec `priority` + `sizes` explicite
- [x] Preload font Geist Sans (latin subset)
- [x] Pas de `<img>` natif sans dimensions

### INP / TBT (Interaction to Next Paint / Total Blocking Time)

- [x] Plausible chargé en `lazyOnload`
- [x] WebGL navbar init différée via `requestIdleCallback` + détection GPU
- [x] Dynamic imports pour composants lourds (calendrier, audio player)
- [x] Suspense streaming sur sections non critiques

### CLS (Cumulative Layout Shift)

- [x] Toutes `<Image>` avec `width`/`height` ou `fill` + parent `aspect-ratio`
- [x] Conteneurs lazy-loaded avec `min-height` / `aspect-ratio`
- [x] `next/font` avec `display: 'swap'` (metric matching auto)
- [x] Bannières onboarding avec placeholder `min-height: 80px`

### Render Blocking / Unused

- [x] `experimental.optimizeCss: true` activé (Next.js 15)
- [x] Tailwind `content` strict ciblé
- [x] Script `pnpm build:analyze` via `@next/bundle-analyzer`

### Cache TTL

- [x] Headers `Cache-Control` sur `_next/static`, `icons`, `images`, `api/auth`, `api/aelf`
- [x] Fichier `public/_headers` Cloudflare miroir
- [x] Service Worker Workbox audité

## Seuils cibles

| Métrique       | Cible     | Mode  |
| -------------- | --------- | ----- |
| Performance    | ≥ 90      | error |
| Accessibility  | ≥ 95      | error |
| Best Practices | ≥ 95      | error |
| SEO            | ≥ 95      | error |
| PWA            | ≥ 90      | error |
| LCP            | ≤ 2500 ms | error |
| CLS            | ≤ 0.1     | error |
| TBT            | ≤ 200 ms  | error |
| FCP            | ≤ 1800 ms | warn  |
| Speed Index    | ≤ 3400 ms | warn  |

## Run commands

```bash
# Audit local complet
pnpm build:cf
pnpm start &
pnpm dlx @lhci/cli@0.14 autorun --config=./lighthouserc.json

# Analyse bundle
pnpm build:analyze

# Tests perf Playwright
pnpm test:perf

# Audit dépendances mortes
pnpm dlx depcheck
```

## Device physique — validation

| Device                | Run                 | Perf | Notes                |
| --------------------- | ------------------- | ---- | -------------------- |
| Xiaomi Redmi 9A       | DevTools Lighthouse | —    | USB debugging Chrome |
| Moto G4 (WebPageTest) | cdg / 4G / 3 runs   | —    | Lien public WPT      |

_Delta simulator vs device réel : < 10 points perf acceptable._
