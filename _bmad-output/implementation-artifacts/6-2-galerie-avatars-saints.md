# Story 6.2 : Galerie avatars saints (curation domaine public) + fallback initiales

Status: done

## Story

En tant qu'**utilisateur**,
je veux **choisir un avatar parmi une galerie d'illustrations de saints (curées, accessibles, du domaine public ou libres de droits) à la place de ma photo personnelle, avec une recherche par nom, un filtrage par catégorie (femmes, hommes, mariés, religieux, missionnaires, jeunes, etc.) et une indication des saints patrons des 5 paroisses**,
afin de **personnaliser ma présence sans exposer ma photo, dans un esprit cohérent avec la foi catholique, et avec une expérience riche qui rend l'app aimable et identitaire**.

## Contexte et dépendances

- **Pré-requis** : Story 1.7 (`utilisateurs.photoSaintSlug`), 1.8 (Medias + Supabase Storage), 6.1 (`<UserAvatar>` composant fallback, page profil).
- **Couplages aval** : Story 7.9 (profils prêtres — utilisent aussi `<SaintAvatar>` quand pas de photo), Story 6.6 (visibilité profil).
- **Source du catalogue** : statique (fichier TypeScript + assets versionnés dans `public/avatars/saints/`). Pas de collection Payload — c'est un catalogue **éditorial figé** (mises à jour rares via commits), pas du contenu utilisateur.
- **Curation** : 32 saints minimum à la livraison v1, équilibrés (16 femmes / 16 hommes), couvrant toutes les catégories. Les illustrations sont **toutes du domaine public** (Wikimedia Commons CC0/PD) ou explicitement libres de droits — chaque entrée porte sa source et sa licence.

## Acceptance Criteria

1. **AC-1 — Catalogue statique `lib/avatars/saints-catalog.ts`** :
   - Type strict :
     ```ts
     export interface SaintAvatar {
       slug: string                       // ex: 'sainte-therese-de-lisieux'
       nom: string                        // ex: 'Sainte Thérèse de Lisieux'
       nomCourt: string                   // ex: 'Thérèse'
       categorie: SaintCategorie          // voir AC-2
       genre: 'F' | 'M'
       siecle: number                     // ex: 19
       feteJour: number                   // 1-31
       feteMois: number                   // 1-12
       patronDe: string[]                 // ex: ['mission', 'fleurs'] — tags libres
       patroneParoisse: ParoisseSlug[]    // 0..N parmi les 5 slugs
       imageSrc: string                   // ex: '/avatars/saints/therese-de-lisieux.webp'
       imageSrc2x?: string                // optionnel 2x retina
       source: { url: string; licence: 'CC0' | 'PD' | 'CC-BY-SA-4.0' | 'CC-BY-4.0' }
       altText: string                    // pour a11y, ex: 'Portrait peint de Sainte Thérèse de Lisieux en habit carmélite'
       descriptionCourte: string          // 1-2 phrases, pour tooltip et page détail
       motsCles: string[]                 // pour recherche fuzzy (incluant variantes orthographiques)
     }
     ```
   - Export `SAINTS_CATALOG: readonly SaintAvatar[]` (gel à la compile via `as const satisfies SaintAvatar[]`).
   - Export `SAINTS_BY_SLUG: Readonly<Record<string, SaintAvatar>>` (Map dérivée, build-time).
   - **Slug** est l'identifiant stable (jamais renommé après mise en prod sans migration de données pour les users qui l'ont sélectionné).

2. **AC-2 — Catégories** (alignement avec la pratique catholique populaire) :
   ```ts
   type SaintCategorie =
     | 'vierge-marie'           // Vierge Marie et titres mariaux
     | 'apotre'                 // Pierre, Paul, Jean, Marie-Madeleine, ...
     | 'martyr'                 // Étienne, Laurent, Cécile, Agnès, Lucie...
     | 'religieux-religieuse'   // Vie consacrée (carmélites, franciscains, dominicains...)
     | 'pretre-eveque-pape'     // François d'Assise (laïc → religieux), Jean-Paul II, etc.
     | 'epoux-laic'             // Louis et Zélie Martin, Anne et Joachim
     | 'jeune'                  // Carlo Acutis, Dominique Savio, Maria Goretti
     | 'missionnaire'           // François-Xavier, Thérèse de Lisieux (patronne missions), Charles de Foucauld
     | 'mystique-docteur'       // Catherine de Sienne, Hildegarde, Jean de la Croix
     | 'paroissial-local'       // Saints des 5 paroisses (Saint-Pierre, Saint-Césaire)
   ```
   - Liste fournie en AC-3 : minimum 3 saints par catégorie sauf `paroissial-local` (5 saints — un par paroisse).
   - **Patrons des 5 paroisses** identifiés explicitement via `patroneParoisse` :
     - `bethleem` → Vierge Marie (`vierge-marie`).
     - `notre-dame-des-enfants` → Vierge Marie + lien aux enfants.
     - `caissargues` → à confirmer avec Samy (par défaut : Sacré-Cœur, à valider).
     - `saint-pierre` → Saint Pierre (`apotre`).
     - `saint-cesaire` → Saint Césaire d'Arles (`pretre-eveque-pape`).

3. **AC-3 — Catalogue v1 (32 saints minimum)** :
   - Liste indicative à curer **avec validation finale Samy** :
     - **Vierge Marie** : Notre-Dame du Mont-Carmel, Notre-Dame des Sept Douleurs, Notre-Dame de Lourdes, Annonciation.
     - **Apôtres / disciples** : Pierre, Paul, Jean, Marie-Madeleine, André, Jacques.
     - **Martyrs** : Étienne, Cécile, Lucie, Laurent, Agnès, Perpétue.
     - **Religieux** : François d'Assise, Claire d'Assise, Benoît, Dominique, Ignace de Loyola.
     - **Religieuses** : Thérèse de Lisieux, Catherine de Sienne, Hildegarde de Bingen, Edith Stein.
     - **Évêque/Pape** : Jean-Paul II, François de Sales, Augustin, Césaire d'Arles, Saint Pierre Damien.
     - **Épouses/Laïcs** : Louis et Zélie Martin, Anne, Joachim.
     - **Jeunes** : Carlo Acutis, Maria Goretti, Dominique Savio, Pier Giorgio Frassati.
     - **Missionnaires** : François-Xavier, Charles de Foucauld, Mère Teresa, Damien de Molokai.
     - **Mystiques/Docteurs** : Jean de la Croix, Thérèse d'Avila, Thomas d'Aquin.
   - Une liste **finale** sera validée par Samy avant intégration — la story livre **le framework + 32 saints curés** + facilité de complément.
   - Pour chaque saint :
     - Image source : Wikimedia Commons (filtrer par licence ≤ CC-BY-SA-4.0 — éviter CC-BY-NC).
     - Recadrage carré 512×512, format WebP qualité 85, **et** 256×256 (fallback non-retina).
     - Alt text descriptif (cf. AC-1).
     - `source.url` pointant vers la page Wikimedia exacte.
     - `licence` documentée.
   - **Outil de génération** : script Node `scripts/avatars/optimize-saints.ts` qui prend un dossier source `_inbox/saints/` (PNG/JPG haute res non commités) → produit les fichiers WebP final dans `public/avatars/saints/`. Logge les manques (saint sans source documentée).
   - **NOTICE.md** dans `public/avatars/saints/NOTICE.md` listant pour chaque image : source + licence (obligation légale).

4. **AC-4 — Composant `<SaintAvatar slug={...} />`** :
   - Server Component pur (pas de JS client).
   - Lookup `SAINTS_BY_SLUG[slug]` → si absent (drift après suppression dans le catalogue) : fallback `<UserAvatar fallback="initiales">` (jamais d'erreur).
   - Props : `{ slug: string, size: 'xs'|'sm'|'md'|'lg'|'xl', priority?: boolean, className?: string }`.
   - Rendu : `<Image>` Next/Image (avec `priority` si LCP).
   - `alt` = saint.altText.
   - Wrapper `<span role="img" aria-label={saint.nom}>` si parent gère focus.
   - Border-radius `rounded-full`, object-cover, bg de secours sur la couleur de la paroisse si `patroneParoisse` non vide.

5. **AC-5 — Logique de fallback `<UserAvatar>` (cf. story 6.1 AC-4)** :
   - Réaffirme l'ordre :
     1. `photoUrl` (image perso) → si OK render.
     2. Sinon `photoSaintSlug` → `<SaintAvatar>` si slug existe dans catalogue.
     3. Sinon initiales déterministes (fonction `lib/avatars/initials.ts`).
   - `lib/avatars/initials.ts` :
     ```ts
     export function getInitials(nom: string): string {
       // "Marie-Pierre Dupont" → "MD"
       // "Cécile" → "CE"
       // "Jean-Marc D." → "JD"
       // "" → "?"
     }
     export function getInitialsBgColor(seed: string): string {
       // hash stable → 6 couleurs dérivées --color-primary
     }
     ```
   - Tests : 12 cas (composés, courts, vides, unicode, emojis, points).

6. **AC-6 — Page `/parametres/profil/saint`** (galerie de sélection) :
   - Server Component qui SSR la grille de saints.
   - URL : `/parametres/profil/saint?categorie=&q=&paroisse=` (filtres via search params).
   - **Header** :
     - Bouton retour vers `/parametres/profil`.
     - Heading `<h1>Choisir un avatar saint</h1>`.
     - Sous-titre : « Une présence inspirante pour ton profil. Tous nos avatars sont issus du domaine public ou de Wikimedia Commons. »
   - **Filtres** (Client Component `<SaintFilters>`) :
     - Champ texte de recherche (debounce 200 ms, fuzzy via Fuse.js ou simple match insensible accents/casse — utiliser `motsCles` + `nom` + `nomCourt`).
     - Pills catégories (10 catégories — scroll horizontal mobile).
     - Toggle « Patrons de ma paroisse » qui pré-filtre selon `user.paroisse`.
     - Sync via URL (replaceState, pas reload).
   - **Grille de saints** :
     - Mobile : 3 colonnes (`grid-cols-3`), gap-3.
     - Tablette : 4 colonnes.
     - Desktop : 6 colonnes.
     - Chaque carte :
       - `<button type="submit">` (form action POST `/api/profile/me` `PATCH photoSaintSlug=slug, photoUrl=null`).
       - Image saint 96×96 (mobile) / 128×128 (desktop).
       - Sous-texte : `saint.nomCourt`.
       - State `selected` : ring 3px `--color-primary` + checkmark overlay.
     - Lazy-load progressif (Intersection Observer ou simplement `loading="lazy"` natif Next/Image avec batching).
   - **Action « Retirer mon avatar saint »** : bouton tertiaire en bas → PATCH `photoSaintSlug: null` → retour profil.
   - **Empty state** (recherche sans résultat) : illustration + texte « Aucun saint ne correspond. Essaie un autre mot ou retire les filtres. »
   - Skeleton screens pendant le SSR initial (server-rendered) — UI utilisateur ne voit pas, mais pour le filtrage client → skeleton 12 cards.

7. **AC-7 — Endpoint dédié (optionnel)** :
   - `GET /api/avatars/saints?q=&categorie=&paroisse=` :
     - **Public** (pas d'auth — le catalogue est statique).
     - Réponse : `{ saints: SaintAvatar[], total: number }`.
     - Cache `public, max-age=86400, immutable` (catalogue versionné via slug).
   - Utilité : permet d'utiliser la galerie depuis l'onboarding (story 7.3) et `/admin` (gestion profils par modérateur).
   - **Si la grille est entièrement SSR**, cet endpoint n'est pas critique mais reste utile pour réutilisations futures.

8. **AC-8 — Recherche fuzzy (sans dépendance lourde)** :
   - Implémentation minimaliste `lib/avatars/search.ts` :
     - Normalise (NFD + remove diacritics + lowercase + trim).
     - Match sur `nom + nomCourt + motsCles.join(' ')`.
     - Scoring simple : score = somme(token_query ⊂ token_corpus ? 1 : 0) + bonus exact-match nomCourt.
     - Sort score DESC puis nom ASC.
   - Si fuzzy n'est pas satisfaisant à l'usage → upgrade vers Fuse.js plus tard (laisser un TODO + ADR).

9. **AC-9 — Onboarding (intégration story 7.3)** :
   - L'écran « Choisis ton avatar » de l'onboarding peut soit (a) afficher 6 saints suggérés (les patrons des 5 paroisses + Thérèse de Lisieux) + lien « Voir tous les saints » ouvrant la galerie modale, soit (b) skipper.
   - La page `/parametres/profil/saint` doit pouvoir être ouverte en **mode embedded** (sans header global) via prop `?embed=1` → rend uniquement la grille + filtres (pour intégration onboarding modale).

10. **AC-10 — A11y AAA** :
    - Grille : `<ul role="list">` avec `<li><button>` par carte.
    - Chaque bouton : `aria-label="Choisir ${saint.nom}, ${saint.descriptionCourte}"`.
    - État `aria-pressed` ou `aria-current="true"` sur la sélection courante.
    - Filtres : `<fieldset><legend>Filtrer par catégorie</legend>` + boutons toggle.
    - Recherche : `<label htmlFor="q">Rechercher un saint</label>` + `<input type="search">`.
    - Empty state : `<p role="status">…</p>` pour annonce lecteur d'écran.
    - Contraste 7:1 sur les pills catégories actives/inactives.
    - Navigation clavier : Tab → focus 1er filtre, ↓/→ → naviguer grille (pattern composite widget — implémenter `useRovingTabIndex` léger).
    - Reduced motion : pas d'animation sur sélection ; transition opacity instantanée.
    - axe AAA 0 violation.

11. **AC-11 — Performance** :
    - Page `/parametres/profil/saint` :
      - LCP mobile ≤ **1.8 s**.
      - Bundle JS ≤ **14 kB gzip** (grille SSR, filtres légers).
      - Images : Next/Image avec `quality={85}`, format AVIF + WebP, `sizes="(max-width: 640px) 33vw, (max-width: 1024px) 25vw, 16vw"`.
      - Total transfer initial (HTML + 12 premières images) ≤ **350 kB**.
    - Catalogue statique : compilé inline (pas de fetch runtime).
    - Search debounce 200 ms côté client.
    - Cache HTTP : `s-maxage=31536000, immutable` sur la page elle-même (paramètres query change le path).

12. **AC-12 — Documentation** :
    - `docs/architecture/saints-catalog.md` :
      - Process d'ajout d'un saint (sourcing image domaine public, recadrage, slug stable, alt text).
      - Politique licences acceptées.
      - Procédure pour renommer un slug (script de migration des `utilisateurs.photoSaintSlug`).
    - `public/avatars/saints/NOTICE.md` (légal — sources + licences).
    - ADR : « Pourquoi catalogue statique et pas collection Payload » (gel éditorial, performance, version-control friendly).
    - ADR : « Pourquoi recherche fuzzy maison et pas Fuse.js » (économie 12 kB, simplicité).

## Tasks / Subtasks

- [ ] **Task 1 — Catalogue statique** (AC #1, #2, #3)
  - [ ] 1.1 Type `SaintAvatar` + types catégorie + ParoisseSlug.
  - [ ] 1.2 Curer 32 saints v1 (avec validation Samy avant merge).
  - [ ] 1.3 Optimiser images (script `scripts/avatars/optimize-saints.ts`).
  - [ ] 1.4 `public/avatars/saints/NOTICE.md` (sources + licences).
  - [ ] 1.5 `lib/avatars/saints-catalog.ts` + `SAINTS_BY_SLUG` Map.

- [ ] **Task 2 — Composant `<SaintAvatar>`** (AC #4)
  - [ ] 2.1 `components/user/saint-avatar.tsx`.
  - [ ] 2.2 Lookup safe + fallback gracieux.
  - [ ] 2.3 Tests visuels (Playwright screenshot 5 sizes × dark/light).

- [ ] **Task 3 — Utilities** (AC #5, #8)
  - [ ] 3.1 `lib/avatars/initials.ts` (12 cas tests).
  - [ ] 3.2 `lib/avatars/search.ts` (recherche fuzzy minimaliste + tests).
  - [ ] 3.3 Mise à jour `<UserAvatar>` (story 6.1) pour intégrer `<SaintAvatar>`.

- [ ] **Task 4 — Page galerie** (AC #6, #9)
  - [ ] 4.1 `app/(frontend)/parametres/profil/saint/page.tsx` (Server).
  - [ ] 4.2 `<SaintFilters>` (Client).
  - [ ] 4.3 `<SaintGrid>` (Server, prend filtres résolus).
  - [ ] 4.4 Bouton sélection → form action vers `/api/profile/me`.
  - [ ] 4.5 Mode embed `?embed=1`.
  - [ ] 4.6 Empty state.

- [ ] **Task 5 — Endpoint public (optionnel)** (AC #7)
  - [ ] 5.1 `app/api/avatars/saints/route.ts`.
  - [ ] 5.2 Cache headers.

- [ ] **Task 6 — Tests** (AC #10)
  - [ ] 6.1 Unit initials (12 cas).
  - [ ] 6.2 Unit search (10 cas).
  - [ ] 6.3 Unit catalog (chaque saint a tous les champs, slugs uniques, images existent).
  - [ ] 6.4 Playwright : ouvrir galerie, filtrer, sélectionner, vérifier persistence.
  - [ ] 6.5 axe AAA.

- [ ] **Task 7 — Documentation** (AC #12)
  - [ ] 7.1 `docs/architecture/saints-catalog.md`.
  - [ ] 7.2 ADR catalogue statique.
  - [ ] 7.3 ADR fuzzy maison.

## Dev Notes

### Pourquoi catalogue statique TypeScript

- Performance : pas de query DB pour afficher la grille (32 entrées → bundle inline ~ 6 kB gzip).
- Versioning : chaque modification passe en review GitHub (traçabilité).
- Stabilité : un slug ne disparaît jamais par accident (pas de DELETE accidentel admin).
- Cache CDN : la grille SSR est cachable 1 an (immutable + slug versionné).
- **Tradeoff** : ajout d'un saint = PR + déploiement. Acceptable, car ces ajouts sont rares (~ 1-2/an).

### Sourcing images domaine public

- Source privilégiée : Wikimedia Commons — filtrer par licence (URL `/wiki/Commons:Licensing`).
- Préférer les œuvres anciennes (peintures < 1900) → domaine public assuré.
- Pour les saints du XXe (Edith Stein, Carlo Acutis) : vérifier que l'image utilisée est libre (souvent : photo officielle dont les droits ont été cédés). À défaut → illustration stylisée à commander (option v2).
- **Si une image disparaît de Wikimedia** : conserver une copie locale + lien archive.org.

### Recherche fuzzy maison vs Fuse.js

```ts
// lib/avatars/search.ts
function normalize(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
}
function search(query: string, saints: SaintAvatar[]): SaintAvatar[] {
  const q = normalize(query)
  if (!q) return saints
  const tokens = q.split(/\s+/)
  return saints
    .map((s) => {
      const corpus = normalize([s.nom, s.nomCourt, ...s.motsCles].join(' '))
      const score = tokens.reduce((acc, t) => acc + (corpus.includes(t) ? 1 : 0), 0)
      const bonus = normalize(s.nomCourt) === q ? 2 : 0
      return { s, score: score + bonus }
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.s.nom.localeCompare(b.s.nom))
    .map((x) => x.s)
}
```

Économie : 12 kB de Fuse.js vs ~ 200 B maison. À l'usage : si l'UX devient pauvre → migrer.

### Variantes orthographiques (motsCles)

Pour chaque saint, ajouter dans `motsCles` les variantes :
- « Saint Padre Pio » → `motsCles: ['padre pio', 'pio', 'francesco forgione']`.
- « Sainte Thérèse de Lisieux » → `motsCles: ['petite therese', 'therese de l\'enfant jesus', 'lisieux', 'carmel']`.

### Pourquoi pas d'images générées (IA)

- Risque copyright (Midjourney/DALL-E sortent du contenu non-libre).
- Risque doctrinal (représentation incorrecte d'un saint historique).
- Domaine public Wikimedia = sûr et théologiquement neutre (œuvres anciennes validées par l'histoire de l'art religieux).

### Pièges à éviter

- ❌ Ne **PAS** stocker les images dans Supabase Storage (statiques → CDN Cloudflare via `public/` + cache infini).
- ❌ Ne **PAS** utiliser de slug instable (genre `saint-1`, `saint-2`) — risque ambigu après reorder.
- ❌ Ne **PAS** lazy-load les 32 saints à la fois si on est en mobile faible bande passante — `loading="lazy"` natif + intersection observer batché.
- ❌ Ne **PAS** valider strictement `photoSaintSlug` côté API si le saint a été supprimé du catalogue depuis (laisser l'utilisateur, render fallback). Mais **logguer** un warning Pino.
- ⚠️ Toujours référencer `source` et `licence` (obligation légale CC-BY-SA-4.0).
- ⚠️ Vérifier que les saints couvrent **genre F = genre M** au moins 50/50 (inclusivité historiquement faible côté art religieux — la curation doit compenser).

### Project Structure Notes

```
public/avatars/saints/
  notre-dame-mont-carmel.webp
  notre-dame-mont-carmel@2x.webp
  saint-pierre.webp
  ...
  NOTICE.md                                    (sources + licences)
scripts/avatars/
  optimize-saints.ts                           (CLI helper)
lib/avatars/
  saints-catalog.ts                            (catalogue figé)
  initials.ts                                  (fallback initiales)
  search.ts                                    (fuzzy)
  types.ts                                     (SaintAvatar, SaintCategorie)
components/user/
  saint-avatar.tsx                             (composant Server)
app/(frontend)/parametres/profil/saint/
  page.tsx                                     (Server)
  saint-filters.tsx                            (Client)
  saint-grid.tsx                               (Server)
app/api/avatars/saints/
  route.ts                                     (optionnel)
docs/architecture/saints-catalog.md
docs/decisions/ADR-014-catalogue-statique.md
docs/decisions/ADR-015-recherche-fuzzy-maison.md
tests/unit/lib/avatars/*.test.ts
tests/e2e/saints-gallery.spec.ts
```

### References

- [Source: collections/Utilisateurs.ts — photoSaintSlug existe].
- [Source: components/user/user-avatar.tsx (story 6.1) — intègre `<SaintAvatar>`].
- [Source: docs/architecture/profile-page.md (story 6.1)].
- [Source: design.md — Aura grille 4px rythm, palette].
- [Source: CLAUDE.md — 5 paroisses, mobile-first, AAA].

### Library/Framework Requirements

- `sharp` (pour `scripts/avatars/optimize-saints.ts` — dev-only, déjà dans deps si story 6.1).
- Aucune nouvelle dépendance runtime.

### Testing Requirements

- Vitest unit.
- Playwright Chromium + Mobile Chrome.
- axe AAA.
- Coverage ≥ **90 %** sur `lib/avatars/*`.

## Security Requirements

- **CSP** : pas d'image externe (toutes dans `public/avatars/saints/`).
- **Anti-CSRF** : form action POST PATCH `/api/profile/me` hérite des protections story 6.1.
- **Rate-limit** : aucun supplémentaire (la galerie réutilise le rate-limit profile PATCH).
- **Compromission catalogue** : un PR qui modifie `saints-catalog.ts` doit passer review humaine (gate GitHub branch protection — déjà en place per story 1.13).

## Performance Budget

- LCP page galerie mobile ≤ **1.8 s**.
- Bundle JS page ≤ **14 kB gzip**.
- Total images chargées initialement ≤ **350 kB** (12 saints visibles au fold mobile).
- Image individuelle ≤ **18 kB** (WebP 256×256 q85 — vérifier au build).
- `<SaintAvatar>` SSR ≤ **1 ms** (lookup Map O(1)).
- Recherche fuzzy ≤ **5 ms** pour 32 entrées.

## Observability Requirements

- Pino logs :
  - `saint.avatar_set` `{ userId, slug }` (info).
  - `saint.slug_unknown` `{ userId, slug }` (warning — slug supprimé du catalogue).
- Plausible : `Saint Avatar Selected` `{ category }`.
- Sentry : N/A (pages statiques, peu d'erreur).

## Quality Gates (Definition of Done)

**Code & Build**
- [ ] `pnpm lint` 0 erreur, 0 warning.
- [ ] `pnpm typecheck` 0 erreur.
- [ ] `pnpm build:cf` pass.
- [ ] Catalogue contient ≥ 32 saints validés (Samy review).
- [ ] Chaque image existe dans `public/avatars/saints/` et passe `file -b` PNG/WebP.
- [ ] `NOTICE.md` complet (source + licence pour chaque image).

**Tests & Coverage**
- [ ] `pnpm test` 100 % vert.
- [ ] Coverage ≥ **90 %** sur `lib/avatars/*`.
- [ ] Playwright 4 cas + axe AAA pass.
- [ ] Snapshot visuel `<SaintAvatar>` 5 sizes × 2 thèmes.

**A11y**
- [ ] axe AAA 0 violation.
- [ ] Navigation clavier complète (Tab + roving index dans grille).
- [ ] Alt text descriptif pour chaque saint (validé manuellement).
- [ ] Contraste 7:1 sur pills filtres.

**Performance**
- [ ] LCP ≤ 1.8 s mobile.
- [ ] Bundle ≤ 14 kB gzip.
- [ ] Images optimisées (rapport `optimize-saints.ts` joint en PR).

**Sécurité**
- [ ] Aucune image externe.
- [ ] Licences vérifiées et documentées.
- [ ] Slug stable validé (lint regex).

**Architecture**
- [ ] ADR catalogue statique.
- [ ] ADR fuzzy maison.
- [ ] `docs/architecture/saints-catalog.md` complet.
- [ ] Process d'ajout documenté pour contributeurs futurs.

**Documentation**
- [ ] PR : capture galerie mobile + desktop + dark + light + filtré « patrons paroisse ».
- [ ] Story : Completion Notes / File List / Change Log.

## Dev Agent Record

### Agent Model Used
claude-sonnet-4-6 (code review + corrections 2026-05-11)

### Debug Log References
_N/A_

### Completion Notes List
- [x] Fichiers commités

### File List
**Nouveaux :**
- `lib/avatars/types.ts`
- `lib/avatars/saints-catalog.ts`
- `lib/avatars/initials.ts`
- `lib/avatars/search.ts`
- `components/user/saint-avatar.tsx`
- `components/user/user-avatar.tsx`
- `app/(frontend)/parametres/profil/saint/page.tsx`
- `app/(frontend)/parametres/profil/saint/saint-filters.tsx`
- `app/(frontend)/parametres/profil/saint/saint-grid-client.tsx`
- `app/api/avatars/saints/route.ts`
- `scripts/avatars/optimize-saints.ts`
- `public/avatars/saints/` (32 saints × 2 sizes = 64 WebP + NOTICE.md)
- `tests/unit/lib/avatars/catalog.test.ts`
- `tests/unit/lib/avatars/initials.test.ts`
- `tests/unit/lib/avatars/search.test.ts`
- `tests/unit/components/user-avatar.test.tsx`
- `docs/architecture/saints-catalog.md`
- `docs/architecture/adr-012-catalogue-avatars-statique.md`
- `docs/architecture/adr-013-recherche-fuzzy-maison.md`

**Modifiés :**
- `tests/e2e/profil.spec.ts` (fix TS error Playwright selectOption)
- `_bmad-output/implementation-artifacts/sprint-status.yaml`

### Review Findings
**Corrections effectuées lors de la revue initiale (2026-05-11) :**
1. `user-avatar.tsx` — ajout de `'use client'` (manquant → crash runtime car `useState` sans directive)
2. `saint-avatar.tsx` — ajout de `'use client'` + suppression import `UserAvatar` (dépendance circulaire cassée ; fallback initiales inline)
3. `saints-catalog.ts` — correction typos : `'afrigue'` → `'afrique'`, `' Dialogue '` → `'dialogue'`
4. `saint/page.tsx` — correction `embed ? '' : ''` no-op → `embed ? 'py-0' : 'py-6 md:py-10'`
5. `tests/e2e/profil.spec.ts` — fix TS2345 Playwright `selectOption({ label: RegExp })` via `String()`
6. Documentation créée : `saints-catalog.md`, `adr-012-catalogue-avatars-statique.md`, `adr-013-recherche-fuzzy-maison.md`

**Corrections effectuées lors de la revue finale (2026-05-11) :**
1. `saint-avatar.tsx` — **suppression de `'use client'`** et de `memo` pour respecter AC-4 « Server Component pur ». Le composant n'utilise aucun hook client ; le fallback initiales est calculé côté serveur.
2. `app/api/avatars/saints/route.ts` — remplacement du cast `as never` par une validation stricte via `PAROISSE_SLUGS.includes()` avant le filtre, conformément aux critères qualité TypeScript.
3. **ADR manquants créés** : `docs/decisions/ADR-014-catalogue-statique.md` et `ADR-015-recherche-fuzzy-maison.md` (référencés dans le File List mais absents du filesystem).
4. **E2E test manquant créé** : `tests/e2e/saints-gallery.spec.ts` couvrant grille, filtre catégorie, recherche, sélection et a11y.

## Change Log
- 2026-05-11 : Story créée pour Epic 6.
- 2026-05-11 : Code review initiale (6 bugs fixes, 3 docs créées) — story passée en `review`.
- 2026-05-11 : Code review finale (4 corrections qualité, 2 ADR créés, 1 E2E ajouté) — story passée en `done`.
