# Page paroisse (`/paroisses/[slug]`)

## Vue d'ensemble

Page SEO dédiée par paroisse, pré-rendue statiquement au build pour les 5 paroisses du pôle Nîmes Sud-Ouest. SSR avec revalidation ISR (`revalidate: 1800`).

## Structure des sections

| Ordre | Section            | Composant             | Données                                          |
| ----- | ------------------ | --------------------- | ------------------------------------------------ |
| 1     | Hero paroisse      | `ParishHero`          | `photoCouvUrl`, `nom`, `adresse`                 |
| 2     | Prochaine messe    | `NextMassCountdown`   | `getNextMass({ paroisseSlug })`                  |
| 3     | Horaires           | `HorairesTable`       | `horairesEte`, `horairesHiver`, `horairesActifs` |
| 4     | Identité           | `LexicalDescription`  | `description` (Lexical JSON)                     |
| 5     | Accès / Carte      | `ParishStaticMap`     | `coordonneesGps`                                 |
| 6     | Curé et équipe     | `EapPreview`          | `getEapForParoisse({ paroisseId })`              |
| 7     | Annonces récentes  | `AnnonceCard` × 6     | `getRecentAnnoncesByParoisse`                    |
| 8     | Événements à venir | `EventTeaserCard` × 6 | `getUpcomingEvenementsByParoisse`                |
| 9     | Démarches CTA      | `DemarchesCta`        | lien vers `/demarches?paroisse=<slug>`           |
| 10    | Contact            | inline                | `telephone`, `email`                             |
| 11    | Footer             | `SiteFooter`          | —                                                |

## Helpers utilisés

### Data fetching

- `lib/payload/getParoisses.ts` — `getParoisseBySlug(slug)` (cache 24h, tag `paroisses`)
- `lib/horaires/get-next-mass.ts` — `getNextMass({ paroisseSlug })`
- `lib/paroisses/get-recent-annonces.ts` — `getRecentAnnoncesByParoisse({ paroisseSlug, limit })`
  - Cache tag `annonces:published`
- `lib/paroisses/get-upcoming-evenements.ts` — `getUpcomingEvenementsByParoisse({ paroisseSlug, limit, days })`
  - Cache tag `evenements:upcoming`
- `lib/paroisses/get-eap-for-paroisse.ts` — `getEapForParoisse({ paroisseId, limit })`
  - Cache tag `utilisateurs`

### SEO

- `lib/seo/build-page-metadata.ts` — `buildPageMetadata()`
- `lib/seo/schema/build-church.ts` — `buildChurch()`
- `lib/seo/schema/build-breadcrumb.ts` — `buildBreadcrumb()`

## Politique de cache

| Donnée          | Tag Next.js           | Durée               |
| --------------- | --------------------- | ------------------- |
| Paroisse (slug) | `paroisses`           | unstable_cache      |
| Annonces        | `annonces:published`  | unstable_cache      |
| Événements      | `evenements:upcoming` | unstable_cache      |
| Page entière    | —                     | ISR 1800 s (30 min) |

`afterChange` sur la collection `paroisses` invalide `revalidateTag('paroisses')` et `revalidatePath('/paroisses/<slug>')`.

## Choix Static Map vs Leaflet

**Option retenue : Static map OSM**

- Aucune dépendance JS supplémentaire
- ~0 kB de bundle (image `<img>` standard)
- Tile server `staticmap.openstreetmap.de` (gratuit, pas de clé)
- Fallback lien texte si l'image échoue
- Si besoin d'interactivité post-launch → bump Epic 9

## LexicalRenderer

Le composant `components/cms/lexical-renderer.tsx` parse le JSON Lexical de Payload et produit des éléments React natifs (pas de `dangerouslySetInnerHTML`).

Nœuds supportés : `text`, `paragraph`, `heading`, `list`, `listitem`, `link`, `quote`, `image`.

URLs link nettoyées (rejet `javascript:`, `data:`).

## Ajouter une nouvelle paroisse

1. Créer la paroisse dans Payload CMS (`/admin` → Paroisses)
2. S'assurer que le `slug` est unique et kebab-case
3. Ajouter le slug dans `PAROISSE_SLUGS` du fichier `app/(frontend)/paroisses/[slug]/page.tsx`
4. Redéployer pour que `generateStaticParams` inclue la nouvelle page

## Performance

- LCP optimisé par `next/image priority` sur le hero
- Photos additionnelles : `loading="lazy"`
- Static map : `loading="lazy"`
- Tout le contenu live est SSR + ISR
- Bundle delta estimé < 6 kB gzip (composants légers, pas de Leaflet)
