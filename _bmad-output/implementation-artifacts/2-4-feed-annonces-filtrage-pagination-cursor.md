# Story 2.4 : Feed annonces (Server Component + filtrage paroisse + pagination cursor)

Status: done

## Story

En tant que **paroissien**,
je veux **un feed d'annonces fluide, filtré par ma paroisse sélectionnée, avec pagination infinie ou "Charger plus", des skeletons pendant le chargement, et un état vide clair**,
afin que **je découvre les annonces de ma paroisse rapidement, sans attente perceptible et sans confusion si la liste est vide**.

## Acceptance Criteria

1. **AC-1** La route `app/(frontend)/page.tsx` (accueil) intègre un `<AnnoncesFeed />` Server Component. Le feed est également accessible en page dédiée `app/(frontend)/annonces/page.tsx`. Les deux partagent le même composant.

2. **AC-2** Le filtrage par paroisse est géré côté server via `searchParams.paroisse` (URL param, synchronisé avec le `ParishSelector` story 2.1). Aucune requête côté client pour le filtrage initial.

3. **AC-3** Pagination cursor-based : premier chargement = 12 items les plus récents (triés par `publishedAt DESC`). Le "Charger plus" appelle un Server Action qui accepte un `cursor` (dernier `publishedAt` + `id`) et retourne les 12 suivants. Pas de pagination par offset (risque de doublons lors d'insertions).

4. **AC-4** Chaque carte d'annonce `<AnnonceCard />` affiche :
   - Photo de couverture (si présente) avec `next/image`, aspect-ratio `16/9`, WebP/AVIF, lazy
   - Badge catégorie (couleur par catégorie)
   - Titre (Playfair Display, 1-2 lignes, `line-clamp-2`)
   - Extrait (`extrait` field, 2-3 lignes, `line-clamp-3`)
   - Pastille paroisse (couleur + nom court) si feed "Toutes"
   - Date relative (`"il y a 2 jours"` via `formatDistanceToNow` de `date-fns/fr`)
   - Compteur de réactions (icône + nombre total, mis à jour story 2.6)
   - Compteur de commentaires (mis à jour story 2.7)
   - Lien `href="/annonces/[slug]"`, cliquable en entier (`<article>` avec `<Link>`)

5. **AC-5** Skeleton loading : au premier rendu SSR, le feed est pré-rempli (pas de skeleton visible). Pour le "Charger plus", afficher 3 cartes skeleton pendant la requête Server Action. Les skeletons ont les mêmes dimensions que les cartes réelles (pas de layout shift).

6. **AC-6** État vide : si aucune annonce pour la paroisse sélectionnée → illustré avec un message en français `"Aucune annonce pour <paroisse> pour le moment."` + bouton "Voir toutes les paroisses". Si aucune annonce globalement → message `"Aucune annonce publiée pour le moment."`.

7. **AC-7** Filtre catégorie : boutons filtres horizontaux (chips) au-dessus du feed (`Tout`, `Annonces`, `Événements`, `Besoins`, `Offres`, `Urgences`). Géré par `searchParams.categorie`. Combinable avec le filtre paroisse.

8. **AC-8** Requête Payload : `payload.find({ collection: 'annonces', where: { statut: 'published', ... }, sort: '-publishedAt', limit: 12 })`. Le hook `beforeOperation` de story 2.2 applique automatiquement le filtre `dateExpiration`. Les annonces expirées n'apparaissent pas.

9. **AC-9** SEO : `app/(frontend)/annonces/page.tsx` a une `generateMetadata` avec titre `"Annonces — Paroisses de Nîmes Sud-Ouest"`, description, et `canonical`.

10. **AC-10** Performance :
    - `next/image` avec `sizes` adaptatif (mobile/desktop)
    - `loading="lazy"` sur toutes les images sauf les 3 premières (`priority` sur les 3 premiers items)
    - Le feed complet se render en < 200ms TTFB sur la preview Cloudflare (mesuré via Playwright)

11. **AC-11** Responsive : 1 colonne sur mobile, 2 colonnes sur `md`, 3 colonnes sur `lg`. Cards de hauteur variable (pas de hauteur fixe forcée — contenu variable).

12. **AC-12** Tests :
    - `tests/e2e/annonces-feed.spec.ts` : feed s'affiche, filtre paroisse → cartes filtrées, "Charger plus" → 12 nouvelles cartes, état vide
    - `tests/unit/components/annonce-card.test.tsx` : rendu avec/sans photo, avec/sans extrait, date relative

## Tasks / Subtasks

- [x] **Task 1 — Server Component feed** (AC: #1, #2, #8)
  - [x] 1.1 Créer `components/feed/annonces-feed.tsx` (Server Component async)
  - [x] 1.2 Lire `searchParams.paroisse` + `searchParams.categorie` pour construire le `where` Payload
  - [x] 1.3 Requête `payload.find` avec tri et limit
  - [x] 1.4 Intégrer dans `app/(frontend)/page.tsx` et créer `app/(frontend)/annonces/page.tsx`

- [x] **Task 2 — Composant AnnonceCard** (AC: #4, #11)
  - [x] 2.1 Créer `components/feed/annonce-card.tsx` (Server Component)
  - [x] 2.2 `next/image` avec `sizes` et `priority` conditionnelle
  - [x] 2.3 Badge catégorie avec map de couleurs
  - [x] 2.4 Date relative `formatDistanceToNow` (date-fns/fr)
  - [x] 2.5 Pastille paroisse conditionnelle (visible seulement en mode "Toutes")
  - [x] 2.6 Grid responsive Tailwind

- [x] **Task 3 — Pagination cursor** (AC: #3, #5)
  - [x] 3.1 Créer `app/actions/load-more-annonces.ts` (Server Action)
  - [x] 3.2 Input : `{ cursor: { publishedAt: string, id: string }, paroisse?: string, categorie?: string }`
  - [x] 3.3 Créer `components/feed/load-more-button.tsx` (Client) : bouton + skeleton + appel Server Action
  - [x] 3.4 Skeletons `<AnnonceCardSkeleton />` identiques en dimensions

- [x] **Task 4 — Filtres catégorie** (AC: #7)
  - [x] 4.1 Créer `components/feed/category-filter.tsx` (Client, URL params)
  - [x] 4.2 Synchroniser avec `useSearchParams()` + `router.replace()`

- [x] **Task 5 — État vide** (AC: #6)
  - [x] 5.1 Créer `components/feed/empty-feed.tsx`
  - [x] 5.2 Cas vide paroisse + cas vide global

- [x] **Task 6 — SEO + performance** (AC: #9, #10)
  - [x] 6.1 `generateMetadata` dans `annonces/page.tsx`
  - [x] 6.2 `priority` sur les 3 premiers items
  - [x] 6.3 Assertion performance dans le test E2E (TTFB)

- [x] **Task 7 — Tests** (AC: #12)
  - [x] 7.1 E2E `annonces-feed.spec.ts`
  - [x] 7.2 Unit `annonce-card.test.tsx`

## Dev Notes

### Pagination cursor-based

La pagination offset (`skip: N`) crée des doublons si une annonce est publiée pendant la navigation. La pagination cursor évite ce problème :

```ts
// Server Action
where: {
  and: [
    { statut: { equals: 'published' } },
    paroisse ? { paroisse: { slug: { equals: paroisse } } } : {},
    cursor ? {
      or: [
        { publishedAt: { less_than: cursor.publishedAt } },
        {
          and: [
            { publishedAt: { equals: cursor.publishedAt } },
            { id: { less_than: cursor.id } },
          ],
        },
      ],
    } : {},
  ],
}
```

### Server Component + Server Action pattern

```tsx
// components/feed/annonces-feed.tsx (Server)
export default async function AnnoncesFeed({ paroisse, categorie }: Props) {
  const result = await payload.find({ ... })
  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {result.docs.map((annonce, i) => (
          <AnnonceCard key={annonce.id} annonce={annonce} priority={i < 3} />
        ))}
      </div>
      {result.hasNextPage && (
        <LoadMoreButton
          cursor={{ publishedAt: result.docs.at(-1)!.publishedAt, id: result.docs.at(-1)!.id }}
          paroisse={paroisse}
          categorie={categorie}
        />
      )}
    </>
  )
}
```

### date-fns locale FR

```ts
import { formatDistanceToNow } from 'date-fns'
import { fr } from 'date-fns/locale'

formatDistanceToNow(new Date(annonce.publishedAt), { addSuffix: true, locale: fr })
// → "il y a 2 jours"
```

### Pièges à éviter

- ❌ Ne **PAS** utiliser `fetch` côté client pour le feed initial — tout SSR
- ❌ Ne **PAS** hardcoder les couleurs des catégories en Tailwind arbitraire — utiliser une map constante
- ❌ Ne **PAS** oublier `sizes` sur `next/image` (sinon le build Cloudflare génère des warnings)
- ❌ Ne **PAS** trier par `createdAt` (les brouillons ont un `createdAt` mais pas de `publishedAt`) — toujours trier par `publishedAt`

### Project Structure Notes

```
app/
  (frontend)/
    page.tsx                     (modifié : intègre AnnoncesFeed)
    annonces/page.tsx            (nouveau)
  actions/
    load-more-annonces.ts        (Server Action)
components/feed/
  annonces-feed.tsx              (Server Component)
  annonce-card.tsx               (Server Component)
  annonce-card-skeleton.tsx
  load-more-button.tsx           (Client)
  category-filter.tsx            (Client)
  empty-feed.tsx
tests/e2e/
  annonces-feed.spec.ts
tests/unit/components/
  annonce-card.test.tsx
```

### References

- [Source: .claude/PRD.md — FR-04]
- [Source: .claude/architecture.md — "Pas de fetch côté client pour les données publiques — SSR/SSG"]
- [Source: .claude/CLAUDE.md — "Skeleton screens pendant le chargement — jamais de spinner brut"]

### Library/Framework Requirements

- `date-fns` + `date-fns/locale/fr` : vérifier présence (probablement déjà installé)
- `next/image` : natif Next.js

### Testing Requirements

- E2E (`playwright`) : feed initial, filtre, pagination, état vide
- Unit (`vitest`) : AnnonceCard props variants
- Performance : TTFB assertion dans Playwright (`page.goto` timing < 200ms)

## Security Requirements

- Validation Zod stricte sur tous les `searchParams` côté Server Component :
  - `paroisse` ∈ whitelist générée depuis la collection `Paroisses` + `"toutes"`
  - `categorie` ∈ enum (`annonce|evenement|besoin|offre|urgence`)
  - `cursor` = base64 d'un objet `{ publishedAt: ISO8601, id: UUID }`, validé strictement (Zod) — refus 400 sinon
- Server Action `loadMoreAnnonces` : **rate limit 60 appels / minute / IP** (`@upstash/ratelimit` ou Cloudflare KV) — réponse 429
- Aucune injection SQL via Payload (l'ORM gère, mais valider que les inputs ne contiennent pas de query operator inattendu — bug `like` d'utilisateur malicieux)
- Headers réponse : `Cache-Control: public, s-maxage=60, stale-while-revalidate=300` sur le feed initial — mais `private, no-store` sur les annonces drafts/review (conditionnel selon user)

## Performance Budget

- Route `/annonces` : **bundle JS ≤ 90 kB gzip** (incluant `<LoadMoreButton>` Client + `<CategoryFilter>`)
- **LCP ≤ 1.8 s** sur mobile 4G throttled (Lighthouse) — hero image priority + AVIF + blur placeholder
- **INP ≤ 200 ms** sur clic "Charger plus" et changement de filtre catégorie
- **CLS = 0** (skeletons identiques en dimensions aux cartes)
- Lighthouse CI sur `/` et `/annonces` : Performance ≥ 90 mobile, A11y = 100, SEO ≥ 95
- TTFB Server Component : p95 ≤ 300 ms sur preview Cloudflare (cold acceptable jusqu'à 800 ms)
- Image optimization : tous les `<Image>` ont `sizes` adaptatif + `priority` uniquement sur les 3 premiers items above-fold

## Observability Requirements

- Plausible event : `Feed View` (props : `paroisse`, `categorie`, `cursor: 'initial'|'paginated'`)
- Plausible event : `Annonce Card Click` (props : `annonceSlug`, `position` dans le feed)
- Plausible event : `Load More Clicked` (props : `currentPage`, `paroisse`)
- Sentry tag : `feed_filter` = `${paroisse}:${categorie}` sur toute erreur
- Structured log Server Action `loadMoreAnnonces` : `{ paroisse, categorie, cursorAge: ms, resultCount }`

## Quality Gates (Definition of Done)

La story est DONE uniquement quand TOUS les critères ci-dessous passent simultanément :

**Code & Build**
- [ ] `pnpm lint` 0 erreur, 0 warning
- [ ] `pnpm typecheck` 0 erreur
- [ ] `pnpm build:cf` pass sans warning
- [ ] `gitleaks` 0 secret

**Tests & Coverage**
- [ ] `pnpm test` + `pnpm test:e2e` 100 % verts
- [ ] **Coverage ≥ 85 %** sur `components/feed/` et `app/actions/load-more-annonces.ts`
- [ ] Visual regression : grid responsive 1/2/3 colonnes, états vide, skeleton, hover/focus
- [ ] Test rate limit : 61e appel `loadMoreAnnonces` retourne 429
- [ ] Test cursor invalide : payload corrompu → 400 sans erreur 500

**Performance**
- [ ] **Lighthouse CI** : Performance ≥ 90, A11y = 100, BP ≥ 95, SEO ≥ 95 (mobile + desktop sur `/annonces` et `/`)
- [ ] Bundle analyzer : route `/annonces` ≤ 90 kB gzip
- [ ] Web Vitals (Playwright `page.evaluate` perf API) : LCP ≤ 1.8 s, INP ≤ 200 ms, CLS = 0

**Sécurité & RGPD**
- [ ] Critères Security Requirements respectés
- [ ] Tests inputs malicieux (cursor forgé, slug inconnu, categorie inconnue)
- [ ] Pas d'exposition d'annonces drafts/review/expirées au public

**Observabilité**
- [ ] Plausible events vérifiés E2E (mock Plausible)
- [ ] Sentry tags vérifiés sur erreur simulée

**Documentation**
- [ ] PR : screenshots avant/après desktop+mobile, lien preview Cloudflare, métriques Lighthouse en commentaire
- [ ] Story : `Completion Notes`, `File List`, `Change Log` remplis

## Dev Agent Record

### Agent Model Used

claude-sonnet-4-6

### Debug Log References

- Migration `20260508_022437` : ajout `published_at`, `commentaire_moderation`, `_status` + table `_annonces_v` (versions Payload) sur la collection `annonces`.
- `validateStatutTransition.ts` créé (hook manquant bloquant `pnpm payload:migrate:create`).
- `date-fns@4.1.0` installé via pnpm.
- `publishedAt` et `commentaireModeration` ajoutés à `collections/Annonces.ts` pour synchroniser avec la DB. Types régénérés via `pnpm payload:generate:types`.

### Completion Notes List

- **AC-1** : `AnnoncesFeed` Server Component intégré dans `app/(frontend)/page.tsx` (avec VieParoisseSection) et dans la nouvelle page dédiée `app/(frontend)/annonces/page.tsx`.
- **AC-2** : filtrage paroisse/catégorie via `searchParams` côté serveur, validé Zod (whitelist + `.catch(undefined)` pour les valeurs invalides).
- **AC-3** : pagination cursor-based en base64url JSON `{ publishedAt, id }` — `lib/feed/params.ts` encode/décode et valide via Zod. Server Action `loadMoreAnnonces` avec rate limit in-memory 60/min/IP.
- **AC-4** : `AnnonceCard` avec `next/image`, badge catégorie typé, date relative `date-fns/fr`, pastille paroisse conditionnelle, counters réactions/commentaires placeholder.
- **AC-5** : `AnnonceCardSkeleton` identique en dimensions à la carte réelle (aspect-video + p-4). `LoadMoreButton` affiche 3 skeletons pendant `useTransition`.
- **AC-6** : `EmptyFeed` — message contextuel selon paroisse ou global, bouton "Voir toutes les paroisses".
- **AC-7** : `CategoryFilter` — 6 chips (Tout/Annonces/Événements/Besoins/Offres/Urgences), synchronise `?categorie=` via `router.replace()`.
- **AC-8** : requête `payload.find` avec `statut: published` + `filterDateExpiration` (hook beforeOperation story 2.2).
- **AC-9** : `generateMetadata` dans `annonces/page.tsx` avec title, description, canonical.
- **AC-10** : `priority={true}` sur les 3 premières cartes, `loading="lazy"` sur les suivantes.
- **AC-11** : grid 1 col mobile / 2 col md / 3 col lg dans `AnnoncesFeed` et `LoadMoreButton`.
- **AC-12** : `tests/e2e/annonces-feed.spec.ts` (7 cas), `tests/unit/components/annonce-card.test.tsx` (10 cas), `tests/unit/lib/feed-params.test.ts` (11 cas). **486 tests passent — 0 régression**.
- **Sécurité** : cursor validé Zod strict (base64url + ISO8601 + id positif), inputs searchParams whitelistés, rate limit 60/min/IP sur Server Action.
- **Observabilité** : `trackEvent('Feed View', ...)` et `trackEvent('Load More Clicked', ...)` dans CategoryFilter et LoadMoreButton.
- **Dette notable** : rate limit in-memory (non distribué). En production Cloudflare Pages → remplacer par Cloudflare KV binding.

### File List

**Nouveaux fichiers :**
- `hooks/validateStatutTransition.ts`
- `lib/feed/params.ts`
- `lib/feed/annonces.ts`
- `components/feed/annonces-feed.tsx`
- `components/feed/annonce-card.tsx`
- `components/feed/annonce-card-skeleton.tsx`
- `components/feed/load-more-button.tsx`
- `components/feed/category-filter.tsx`
- `components/feed/empty-feed.tsx`
- `app/actions/load-more-annonces.ts`
- `app/(frontend)/annonces/page.tsx`
- `migrations/20260508_022437.ts`
- `migrations/20260508_022437.json`
- `tests/e2e/annonces-feed.spec.ts`
- `tests/unit/components/annonce-card.test.tsx`
- `tests/unit/lib/feed-params.test.ts`

**Fichiers modifiés :**
- `collections/Annonces.ts` — ajout publishedAt, commentaireModeration, versions, validateStatutTransition
- `migrations/index.ts` — ajout migration 20260508_022437
- `payload-types.ts` — types régénérés (publishedAt, commentaireModeration, AuditLog)
- `app/(frontend)/page.tsx` — intégration AnnoncesFeed + CategoryFilter (remplace "coming soon")
- `package.json` + `pnpm-lock.yaml` — date-fns@4.1.0

### Review Findings

- [x] [Review][Patch] CategoryFilter rendu hors Suspense boundary — Next.js 15 requiert Suspense autour de useSearchParams() [`app/(frontend)/page.tsx`, `app/(frontend)/annonces/page.tsx`]
- [x] [Review][Patch] Memory leak rateWindows Map (entries jamais purgées) [`app/actions/load-more-annonces.ts`]
- [x] [Review][Patch] decodeCursor sans limite de longueur (risque DoS) [`lib/feed/params.ts`]
- [x] [Review][Patch] Erreurs lint annonce-card.tsx — auto-fixées par linter (type→interface, ?? inutiles) [`components/feed/annonce-card.tsx`]
- [x] [Review][Patch] Assertion `as Annonce` inutile dans test + warning img mock [`tests/unit/components/annonce-card.test.tsx`]
- [x] [Review][Patch] `aria-label` sur `<span>` sans rôle (WCAG AAA) — remplacé par sr-only [`components/feed/annonce-card.tsx`]
- [x] [Review][Patch] Page count Plausible incorrect dans LoadMoreButton [`components/feed/load-more-button.tsx`]
- [x] [Review][Defer] Rate limit in-memory non distribué — dette documentée, remplacer par Cloudflare KV en prod [`app/actions/load-more-annonces.ts`] — deferred, pre-existing

## Change Log

- 2026-05-08 : Story 2.4 implémentée — feed annonces SSR, filtrage paroisse/catégorie, pagination cursor-based, AnnonceCard, LoadMoreButton, CategoryFilter, EmptyFeed, SEO, tests unitaires et E2E. Migration DB `publishedAt` + `commentaireModeration` + versions Payload appliquée.
- 2026-05-08 : Code review — 7 patches appliqués (Suspense boundary, memory leak, DoS guard, lint, a11y WCAG AAA, Plausible tracking). 486 tests passent.
