# Feuille paroissiale — Architecture

## Vue d'ensemble

La feuille paroissiale est un **arteffact PDF dérivé** généré automatiquement à partir des données structurées du diocèse (annonces, événements, horaires, lectures AELF, vie paroissiale RGPD-compliant, intentions de prière).

- **Fonction pure** : `generateFeuillePdf(input) → output`
- **Déterministe** : mêmes inputs → même PDF byte-à-byte
- **Node.js uniquement** : `@react-pdf/renderer` requiert `fs`/streams
- **Stockage** : Supabase Storage (story 8.2/8.3)

## Direction artistique

- **Palette** : N&B moderne — `#000000`, `#1a1a1a`, `#4a4a4a`, `#9a9a9a`, `#f5f5f5`
- **Typographie** : EB Garamond (titres) + Inter (corps), embarquées dans le PDF
- **Format** : A4 portrait, 2 colonnes + bandeau en-tête pleine largeur
- **Filets** : 0.5 pt `#000000`, aucune ombre ni dégradé

## Structure du code

```
lib/feuille-paroissiale/
  generate-pdf.ts         # Fonction pure principale (story 8.1)
  regenerate.ts           # Service de régénération + lock + déduplication (story 8.2)
  enqueue-regeneration.ts # Queue de debounce in-memory (story 8.2)
  week.ts                 # Helpers semaine ISO Europe/Paris DST (story 8.2)
  document.tsx            # Composant racine React PDF
  styles.ts               # StyleSheet centralisé (palette N&B)
  fonts.ts                # Font.register singleton
  lexical-to-text.ts      # Sanitizer Lexical → texte plain
  data-loaders.ts         # 7 loaders de données
  components/
    feuille-header.tsx
    feuille-liturgical-strip.tsx
    feuille-section-horaires.tsx
    feuille-section-confessions.tsx
    feuille-section-lectures.tsx
    feuille-section-annonces.tsx
    feuille-section-evenements.tsx
    feuille-section-vie-paroisse.tsx
    feuille-section-intentions.tsx
    feuille-footer.tsx
```

## Ajouter une section

1. Créer le composant dans `components/feuille-section-xxx.tsx`
2. L'importer dans `document.tsx`
3. Passer les données via `FeuilleDocumentData`
4. Mettre à jour `GenerateFeuilleOutput.sections`
5. Ajouter le loader dans `data-loaders.ts` si nécessaire

## Modifier la mise en page sans casser le déterminisme

- Ne jamais utiliser `Date.now()`, `Math.random()`, `crypto.randomUUID()`
- Passer `generatedAt` en input explicite
- Ordre déterministe des items (trier par `createdAt asc` ou clé naturelle)
- `Font.register` doit charger les mêmes fichiers à chaque exec

## Limitations PDF/UA

- `@react-pdf/renderer` ne supporte pas nativement PDF/UA complet
- Métadonnées basiques (`title`, `author`, `subject`, `keywords`, `language`) sont injectées
- Structure logique via styles cohérents (`h1`-like via tailles de police)

## Régénération automatique (story 8.2)

### Déclencheurs

| Source        | Collection          | Champ clé                                   | Semaines visées                    |
| ------------- | ------------------- | ------------------------------------------- | ---------------------------------- |
| Annonce       | `annonces`          | `publishedAt`                               | Semaine couvrant la date           |
| Événement     | `evenements`        | `dateDebut`                                 | Semaine courante + suivante        |
| Horaire       | `paroisses`         | `horairesActifs`, `confession`, `adoration` | Courante + suivante                |
| Intention     | `intentions-priere` | `createdAt`                                 | Courante (toutes paroisses)        |
| Vie paroisse  | `vie-paroisse`      | `dateEvenement`                             | Semaine couvrant la date           |
| Manuel        | —                   | —                                           | Choix admin                        |
| Cron fallback | —                   | —                                           | Courante (lundi 6h + quotidien 3h) |

### Flow

1. **Hook `afterChange`** : détecte le changement, extrait la paroisse + semaine, appelle `enqueueFeuilleRegeneration()`.
2. **Debounce** : accumulation 45 s. Timer non-reset (anti-famine). Coalescing des docIds.
3. **Lock** : `Map<slug+week, Promise>` empêche les race conditions.
4. **Génération** : `generateFeuillePdf()` produit le buffer + `contentHash`.
5. **Déduplication** : skip si `contentHash` inchangé (sauf `force=true`).
6. **Upload** : Supabase Storage (bucket public, clé `feuilles/<slug>/<YYYY-Www>.pdf`).
7. **Upsert** : collection `feuilles-paroissiales` (version incrémentée).
8. **Audit** : log `AuditLogs` avec `action: 'feuille.regenerated'`.

## Stockage

- **Bucket** : `feuilles-paroissiales` (Supabase Storage, public read).
- **Clés** : `feuilles/{slug}/{YYYY-Www}.pdf`.
- **Cache-Control** : `public, max-age=300, s-maxage=600`.
- **Collection** : `feuilles-paroissiales` trace les versions, hash, taille, durée.

## Procédure de mise à jour du snapshot

1. Modifier la DA/styles
2. Exécuter `pnpm test -u` pour mettre à jour le snapshot `contentHash`
3. Vérifier manuellement le rendu PDF
4. Commiter le nouveau snapshot

## Endpoint public (story 8.3)

### Route

`GET /api/feuille/[paroisse]` — runtime `edge` (Cloudflare Pages).

- **Proxy Supabase Storage** (Stratégie A) : pas d'accès Payload depuis l'edge.
- **Convention de chemin** : `feuilles/<slug>/<yyyy-Www>.pdf` dans le bucket public.
- **ETag** natif Supabase utilisé pour les headers HTTP (zero compute).
- **304** : `If-None-Match` → 304 sans body ; `If-Modified-Since` → 304 si applicable.

### Query params

| Param      | Type       | Défaut           | Description                                  |
| ---------- | ---------- | ---------------- | -------------------------------------------- |
| `week`     | `yyyy-Www` | semaine courante | Semaine ciblée                               |
| `download` | `1`        | —                | Force `Content-Disposition: attachment`      |
| `version`  | `N`        | —                | Préparation historique (ignoré actuellement) |

### Headers réponse (succès)

```
Content-Type: application/pdf
Content-Length: <bytes>
Content-Disposition: inline; filename="feuille-paroissiale-<slug>-<week>.pdf"
ETag: "<etag-supabase>"
Cache-Control: public, max-age=300, s-maxage=600, stale-while-revalidate=86400
Vary: Accept-Encoding
Content-Security-Policy: sandbox
X-Robots-Tag: noindex, nofollow
X-Feuille-Week: <week>
X-Feuille-Source: cdn
```

### Codes erreur

| Status | Code                   | Cas                                   |
| ------ | ---------------------- | ------------------------------------- |
| 400    | `INVALID_PARISH`       | Slug non whitelisté                   |
| 400    | `INVALID_WEEK_FORMAT`  | Week mal formé                        |
| 404    | `NOT_FOUND`            | PDF absent pour cette semaine         |
| 429    | `RATE_LIMITED`         | 60 req/min dépassé                    |
| 503    | `UPSTREAM_UNAVAILABLE` | Supabase down (retry 1×, timeout 2 s) |

### Cache CDN

- Cloudflare cache les 200 PDF selon `s-maxage=600`.
- **Purge** automatique à chaque régénération via `lib/cdn/purge-cloudflare.ts`.
- Purge non-bloquante : si échec, le SWR (24 h) finit par rafraîchir.

### Sécurité

- Rate limit KV (60 req/min/IP).
- CORS restreint : domaine prod + `*.pages.dev` + localhost.
- `X-Robots-Tag: noindex` pour éviter l'indexation du PDF par Google.
- CSP `sandbox` sur le PDF response.

## Runtime

- **Génération** : obligatoirement Node.js — pas compatible Cloudflare Workers
- **Endpoint** : edge runtime (proxy, zero compute)
- Génération ≤ 400 ms p95 sur Node local
- Mémoire pic ≤ 80 MB
- Taille PDF cible ≤ 250 KB (≤ 500 KB max)
