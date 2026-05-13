# Architecture — Sync dynamique des campagnes de donations

## Vue d'ensemble

La plateforme synchronise automatiquement (1×/h) la liste des campagnes de donations publiées par le diocèse depuis une source externe, les stocke dans une collection cache locale, et les affiche sur `/dons`.

## Mode de fonctionnement

| Mode         | Déclencheur                                          | Source                                                  |
| ------------ | ---------------------------------------------------- | ------------------------------------------------------- |
| **API**      | `DIOCESE_CAMPAGNES_PROVIDER_MODE=api`                | Endpoint JSON configuré via `DIOCESE_CAMPAGNES_API_URL` |
| **Scraping** | `DIOCESE_CAMPAGNES_PROVIDER_MODE=scraping`           | Page HTML scrapée via `DIOCESE_CAMPAGNES_SCRAPING_URL`  |
| **Noop**     | `DIOCESE_CAMPAGNES_PROVIDER_MODE=noop` ou aucune URL | Aucune source — section campagnes omise sur `/dons`     |

## Fichiers clés

- `collections/CampagnesDonationsCache.ts` — collection Payload (cache local)
- `lib/dons/providers/provider.ts` — interface abstraite `CampagnesProvider`
- `lib/dons/providers/api-provider.ts` — implémentation API (Zod + retry)
- `lib/dons/providers/scraping-provider.ts` — implémentation scraping (linkedom + fallback CSS)
- `lib/dons/providers/noop-provider.ts` — implémentation vide
- `lib/dons/providers/get-provider.ts` — factory selon env
- `lib/dons/sync-campagnes.ts` — logique de diff create/update/deactivate
- `app/api/cron/campagnes-sync/route.ts` — cron handler (toutes les heures à HH:13)
- `app/api/admin/campagnes/sync/route.ts` — trigger manuel (rate limit KV)
- `components/dons/campagnes-diocese-grid.tsx` — UI section campagnes

## Flux de données

```
Source externe (API / HTML)
    ↓
Provider (adapter pattern)
    ↓
syncCampagnes() — diff + sanitization + whitelist
    ↓
CampagnesDonationsCache (Payload + Postgres)
    ↓
Page /dons (SSR — tri par priorité desc, dateDebut desc)
```

## Politique de bande passante

- **Fréquence** : 1 requête/heure maximum (cron Cloudflare HH:13).
- **User-Agent** : `ParoissesNimesSudBot/1.0` avec URL contact bot.
- **Timeout** : 15 s sur la source.
- **Retry** : 1× avec backoff 2 s (API uniquement).
- **Fallback** : si source down, le cache existant reste affiché (badge stale).

## Mise à jour des sélecteurs CSS (scraping)

Si le site diocèse change de mise en page :

1. Modifier `lib/dons/providers/scraping-selectors.ts` :
   - `SELECTORS_V1` pour le nouveau format.
   - `SELECTORS_FALLBACK` pour un fallback plus permissif.
2. Ajouter un fixture HTML dans `tests/fixtures/diocese/`.
3. Mettre à jour `tests/unit/lib/dons/providers/scraping-provider.test.ts`.

## Ajouter un nouveau provider

1. Implémenter `CampagnesProvider` dans un nouveau fichier sous `lib/dons/providers/`.
2. Exporter une factory `createXxxProvider(): CampagnesProvider | null`.
3. Brancher dans `get-provider.ts`.
4. Mettre à jour `lib/env.ts` si nouvelle variable d'environnement requise.

## Sécurité

- Sanitization des champs texte via `sanitize-html` (strip tags).
- Whitelist des domaines URL/image (`*.catholique.fr`, `donnons-gard-catholique.fr`).
- Access control : `read = public`, `create/update/delete = système uniquement` (routes avec `overrideAccess`).
- Audit log sur chaque sync.
