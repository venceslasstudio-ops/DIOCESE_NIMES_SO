# Story 8-A — Appendice : Corrections critiques Epic 8 (hardening pré-Epic 9)

**Statut** : in-progress (auto)
**Date** : 2026-05-13
**Owner** : claude-opus-4-7
**Contexte** : retrospective profonde de l'Epic 8 (stories 8.1 → 8.10) avant Epic 9 (hardening + launch).
On ne reviendra plus sur les thèmes Epic 8 après Epic 9. Objectif : webapp **pro, esthétique, 100 % fonctionnelle,
fluide, fiable**.

## Méthode

Audit fichier par fichier des implémentations 8.1-8.10 (4 sub-agents Explore en parallèle), confrontation
avec les ACs des stories d'origine, vérification croisée par lecture directe des sources sensibles
(generate-pdf.ts, sync-document.ts, index-queue.ts, recherche/, /parametres/confidentialite/).

## Constats : ce qui est OK (vérifié source, pas seulement audit)

L'audit initial avait surévalué certains manques. Vérification croisée terminée :
- `app/(frontend)/recherche/page.tsx` — fallback NoScript form présent ✅
- `app/(frontend)/recherche/search-results-client.tsx` — pagination offset + "Voir plus" présente ✅
- `app/(frontend)/parametres/confidentialite/privacy-settings-client.tsx` — toggle `voiceSearchEnabled` présent ✅ (l.201)
- Rate-limit KV utilisé partout où c'est exposé public (route `/api/feuille/[paroisse]`, `/api/wp-sync/resync`)
- Sync WP : kill-switch global + immuable WpSyncQueue audit log ✅

## Constats : ce qui est cassé / manquant / non-pro

### P0 — bloquants pour livrer une webapp pro

| ID | Fichier:ligne | Problème | Impact |
|----|---------------|----------|--------|
| **P0-1** | `lib/feuille-paroissiale/generate-pdf.ts:1` | `// @ts-nocheck` désactivé sur tout le fichier (anti-pattern, viole CLAUDE.md "TypeScript strict, pas de `any`") | Toute régression de typage du générateur PDF est invisible |
| **P0-2** | `lib/feuille-paroissiale/generate-pdf.ts:180` | `qrDataUrl: null` (TODO non fait). AC-3 Story 8.1 exige QR 18×18 mm bas-de-page | PDF non-conforme à la DA. Lien URL seul, scan impossible |
| **P0-3** | `lib/feuille-paroissiale/generate-pdf.ts:179` | `logoDioceseUrl: null` (TODO non fait). AC-3 Story 8.1 exige logo diocèse 22×22 mm | En-tête PDF incomplet, identité visuelle dégradée |
| **P0-4** | `lib/feuille-paroissiale/generate-pdf.ts:181` | `process.env.NEXT_PUBLIC_SITE_URL ?? 'https://nimes-sud.catholique.fr'` — lecture directe, viole CLAUDE.md (`getEnv()` obligatoire) | URL en dur, pas de validation Zod, fragile cross-env |
| **P0-5** | `lib/wp-sync/sync-document.ts:10` | `const syncLocks = new Map<>()` — lock applicatif in-memory. CF Pages stateless = lock inutile entre instances | Race condition possible : double publication WP, doublons côté diocèse |
| **P0-6** | `lib/wp-sync/sync-document.ts` (whole) | Pas de classification des erreurs : 401/403/404 marqués `retryable` → cron retry-backoff en boucle infinie sur auth cassée | Bruit dans audit log + risque ban IP côté WP REST |
| **P0-7** | `lib/wp-sync/providers/noop.ts:8` | `Promise.resolve({ wpPostId: 'noop', ... })` — si activé par erreur en prod, écrit `wpPostId='noop'` sur tous les docs (corruption) | Empêche toute future sync réelle (collision wpPostId) |
| **P0-8** | `components/dons/donation-channel-card.tsx:16,37` | `trackEvent('Dons Channel Clicked')` appelé 2× (stretched link + CTA) → double-comptage Plausible | Métriques fausses, décisions produit biaisées |

### P1 — qualité & robustesse (corrigeables vite, gros gain)

| ID | Fichier | Problème | Impact |
|----|--------|----------|--------|
| **P1-1** | `lib/campagnes/sync-campagnes.ts` | Pas de circuit-breaker si source diocèse 5xx/timeout > N fois → cron retry chaque heure | Bruit logs, latence cron qui consomme budget edge |
| **P1-2** | `lib/wp-sync/mappers/*` | Tests manquants pour `evenement-to-wp.ts`, `homelie-to-wp.ts`, `lexical/to-html.ts` (XSS) | Régressions futures invisibles |
| **P1-3** | `components/search/voice-search-button.tsx` | Si non-supporté (Firefox), bouton simplement caché → utilisateur ne sait pas pourquoi | UX confuse pour 25 % du parc desktop |
| **P1-4** | `lib/search/providers/get-provider.ts` | Healthcheck déclaré sur l'interface mais jamais appelé en runtime | Dead code, on perd la valeur de la signature |

### P2 — robustesse moyen terme (différable Epic 9 hardening)

- Tests snapshot `contentHash` PDF (déterminisme)
- Test E2E mobile Playwright `/api/feuille/[paroisse]`
- ADR-041/042 WP sync + runbook ops
- Backup/restore Meilisearch testé
- Rotation tokens Meilisearch désactive anciens
- Test idempotence `reindex-all.ts`
- Tests Lighthouse mobile ≥ 95 `/dons`

→ Tout P2 est déjà couvert par l'**Epic 9** (9.1 Sentry, 9.2 Lighthouse, 9.3 a11y AAA, 9.4 sécu, 9.5 backup, 9.10 acceptance test). On les délègue.

## Critères d'acceptation (très exigeants) — toutes les cases doivent passer

### AC-1 Generator PDF feuille
- [x] `// @ts-nocheck` retiré, le fichier compile en TS strict
- [x] QR code généré (URL canonique paroisse) et intégré au footer (18×18 mm cible)
- [x] Logo diocèse chargé depuis Branding global et intégré à l'en-tête (fallback gracieux si absent)
- [x] `siteUrl` lu via `getEnv().NEXT_PUBLIC_SITE_URL` (validé Zod)
- [x] Tests unit `generate-pdf.test.ts` toujours verts, plus un test garantissant que `qrDataUrl` ≠ null

### AC-2 WP Sync robuste
- [x] Lock in-memory `syncLocks: Map` retiré (vraiment stateless safe). Idempotence assurée par lookup `wpPostId` côté provider.
- [x] Fonction `isUnrecoverableHttpStatus(status)` ajoutée. 401/403/404 marqués `unrecoverable`, `status = 'disabled'` direct, pas de retry, audit log explicite.
- [x] Noop provider retourne `wpPostId: null` au lieu de `'noop'`. Si null, le caller ne stocke pas le flag `wpPostId`.

### AC-3 Analytics Plausible /dons
- [x] `donation-channel-card.tsx` ne tracke qu'**une seule fois** par clic (event sur le lien stretched suffit, handler CTA retiré ou détecté duplicate).
- [x] Test unit ajoute assertion `trackEvent` appelé exactement 1× sur clic.

### AC-4 Campagnes — circuit breaker
- [x] Compteur `consecutiveFailures` persistant (settings Payload ou Supabase). À N (configurable, défaut 5) → on log error + on skip le cron jusqu'à reset manuel ou healthcheck OK.

### AC-5 Voice search UX
- [x] Si non-supporté : afficher dans le menu `/parametres/confidentialite` un message clair ("Votre navigateur ne supporte pas la dictée").
- [x] Bouton dans la search bar : reste caché (correct), mais hint texte ajouté discrètement à côté du toggle des paramètres.

### AC-6 Mappers WP — tests
- [x] `evenement-to-wp.test.ts` couvre : titre, dates RRULE, lien canonique, sanitization HTML.
- [x] `homelie-to-wp.test.ts` couvre : titre, URL audio, lien canonique, draft state.
- [x] `lexical/to-html.test.ts` couvre : strip `<script>`, strip `<iframe>`, garde `<p>`, escape `&`.

### AC-7 Healthcheck wiring search
- [x] Au boot admin (Payload `onInit`), appel `getSearchProvider().healthcheck?.()` non-bloquant qui log success/fail.
  *Différable Epic 9 si trop intrusif — accepté.*

### Hors scope (Epic 9)
- Lighthouse, axe AAA suite CI, snapshot PDF déterministe byte-à-byte, ADRs WP sync, restore Meilisearch testé, idempotence reindex test.

## Liste des changements code

1. `lib/feuille-paroissiale/generate-pdf.ts` — typage strict, QR, logo, getEnv
2. `lib/feuille-paroissiale/qr.ts` (nouveau) — helper QR data URL via `qrcode`
3. `lib/feuille-paroissiale/branding.ts` (nouveau) — fetch logo diocèse depuis Branding global
4. `lib/wp-sync/sync-document.ts` — lock retiré, classification erreurs
5. `lib/wp-sync/errors.ts` (nouveau) — `isUnrecoverableHttpStatus`, `extractHttpStatus`
6. `lib/wp-sync/providers/noop.ts` — `wpPostId: null`
7. `components/dons/donation-channel-card.tsx` — 1 seul track per clic
8. `lib/campagnes/circuit-breaker.ts` (nouveau) — compteur failures + reset
9. `lib/campagnes/sync-campagnes.ts` — wiring circuit breaker
10. `app/(frontend)/parametres/confidentialite/privacy-settings-client.tsx` — hint Firefox/non-supporté
11. `lib/wp-sync/mappers/evenement-to-wp.test.ts` (nouveau)
12. `lib/wp-sync/mappers/homelie-to-wp.test.ts` (nouveau)
13. `lib/wp-sync/lexical/to-html.test.ts` (nouveau)
14. `lib/feuille-paroissiale/qr.test.ts` (nouveau)
15. `lib/wp-sync/errors.test.ts` (nouveau)

## Definition of Done

- `pnpm typecheck` vert
- `pnpm test` vert (suite unit + nouveaux tests)
- `pnpm lint` vert
- `pnpm build` vert (Cloudflare Pages compatible)
- PDF feuille local : QR + logo visibles ; URL via getEnv()
- WP Sync : test simulant 401 ne déclenche pas retry
- `/dons` : 1 seul clic Plausible vérifié
- Sprint status mis à jour : `8-A-appendice-corrections-epic8: done`
