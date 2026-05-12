# Story 7.10 : Page « Notre équipe » (trombinoscope avec 10 personnes du context)

Status: review

## Story

En tant que **paroissien ou visiteur**,
je veux **arriver sur `/equipe` et voir un trombinoscope clair de l'ensemble pastoral Nîmes Sud-Ouest — prêtres, diacres, religieux, responsables EAP — regroupés par paroisse ou par fonction, avec filtres et lien vers chaque profil public détaillé**,
afin de **mettre des visages sur la communauté qui anime mes paroisses, et identifier rapidement la bonne personne à solliciter**.

## Contexte et dépendances

- **Pré-requis** :
  - Story 7.9 (collection `Utilisateurs` étendue + slugs + champs publics + profils `/equipe/[slug]`).
  - Story 6.1 (`<UserAvatar>` partagé).
  - Story 7.5 (Schema.org ItemList + Breadcrumb).
  - Story 2.1 (ParishSelector — pour filtre).
- **Couplages** :
  - Story 7.6 (page paroisse — `<EapPreview>` qui pioche dans la même source).
  - Story 7.4 (sitemap-equipe.xml).
  - Story 9.8 (seed data NDE complète — fournit les 10 personnes minimum).
- **Source de vérité** : `Utilisateurs` where `publicProfile=true && !archived && !suspendedUntil`.
- **Hors-périmètre** :
  - Édition (déjà story 7.9 + 6.1).
  - Bulk add (admin Payload UI direct).

## Acceptance Criteria

1. **AC-1 — Route `/equipe`** :
   - Fichier : `app/(frontend)/equipe/page.tsx`.
   - SSR avec `revalidate: 1800` (30 min).
   - `generateMetadata` :
     - Title : `« Notre équipe — Prêtres, diacres, responsables EAP — Nîmes Sud-Ouest »` (max 60).
     - Description : `« Découvrez l'équipe pastorale des 5 paroisses du pôle Nîmes Sud-Ouest : prêtres, diacres, religieux et responsables EAP au service de la communauté. »` (max 160).
     - Canonical : `/equipe` (sans query).
     - OG image : Branding default.
   - Schema.org `ItemList` (story 7.5 helper, items = Person liens) + Breadcrumb.

2. **AC-2 — Structure** :
   1. **Hero compact** : H1 `« Notre équipe »` + sous-titre `« Au service des 5 paroisses du pôle Nîmes Sud-Ouest. »`.
   2. **Filtres** : barre horizontale sticky-top mobile (≤ 96 px sous navbar) avec :
      - Filtre paroisse (réutilise `<ParishSelector>` story 2.1 + option "Toutes").
      - Filtre catégorie pastorale (`<CategorieFilter>` chips : "Tous", "Prêtres", "Diacres", "Religieux/se", "EAP", "Laïcs"). Si on est sur "Toutes paroisses + Tous catégorie" → affichage par paroisse (groupes). Sinon affichage flat trié par `ordreAffichage`.
   3. **Grille trombinoscope** : grid responsive.
      - Mobile : 2 col.
      - Tablet : 3 col.
      - Desktop : 4-5 col.
   4. **Empty state** : si filtre retourne 0 → message empathique + lien pour clear.
   5. **Footer** commun.

3. **AC-3 — Carte personne `<EquipeCard>`** :
   - Composant `components/equipe/equipe-card.tsx`.
   - Aspect 1:1.2 (légèrement portrait) :
     - Avatar centré haut (`<UserAvatar size="lg">` 96 px).
     - Sous : H3 nom complet (Geist 16 px bold).
     - Sous : `jobTitle` (Geist 13 px italique).
     - Sous : pilule paroisse (cliquable indépendant — `<Link onClickStopPropagation>` ).
     - Bas : flèche `→` indiquant lien profil.
   - Card cliquable entière → `/equipe/<slug>`.
   - Hover : élévation + couleur fond légèrement variante.
   - Focus visible.
   - `aria-label="Voir le profil de <nom>, <jobTitle> à <paroisse>"`.
   - Si plusieurs paroisses, afficher la première + chip `+N` (clic ouvre modal listant ? — non, simple texte "+ 2 autres" sans interaction pour rester simple).

4. **AC-4 — Groupage par paroisse (vue par défaut)** :
   - Quand "Toutes paroisses + Tous catégorie" :
     - Affichage sectionné par paroisse (`<section>` × 5).
     - Chaque section : titre H2 paroisse + cards de cette paroisse.
     - Si une personne a `paroissesAffichagePublic` multiples → apparaît dans chaque section concernée (test : pas de doublon dans une même section ; bien dans plusieurs sections différentes).
     - Personnes sans paroisse mais EAP transverse → section "Au service de l'ensemble pastoral" en dernière.
   - Quand un filtre paroisse OU catégorie est actif :
     - Affichage flat (grid simple sans groupes).
     - Tri par `ordreAffichage` ASC puis `nom` ASC.

5. **AC-5 — Filtres URL synchronisés** :
   - `?paroisse=<slug>|toutes` (default `toutes`).
   - `?categorie=pretre|diacre|religieux|eap|laic|tous` (default `tous`).
   - URL bookmarkable.
   - Changement filtre via radio → `router.replace` sans full reload (scroll: false).

6. **AC-6 — A11y AAA** :
   - `<h1>` unique : "Notre équipe".
   - `<h2>` par section paroisse (si vue groupée).
   - Cards : `<a>` parent (link wrapping card), nested `<a>` paroisse → préférer `<button>` pour éviter `<a>` imbriqué (illégal HTML). Pattern : card est `<article>` non-cliquable ; CTA bouton "Voir le profil" interne + chip paroisse `<a>`. Ou : card entièrement `<Link>` et chip paroisse `<a>` via `event.stopPropagation` côté JS uniquement (mais HTML imbriqué `<a>` reste invalide → **interdire**). **Décision** : card = `<a>` autour de l'ensemble SAUF la chip paroisse, qui est positionnée hors du `<a>` en CSS via `position: absolute`. Composant clean.
   - Filtres : `<fieldset>` `<legend>` + `<input radio>`.
   - Sticky filter bar : sticky `top-[64px]` (sous navbar), z-index < navbar.
   - Test axe AAA.
   - Navigation clavier : Tab parcourt filtres puis cards dans l'ordre row-major.
   - Lecteur d'écran : annoncer total `<aria-live="polite">N personnes affichées</aria-live>` à chaque change filtre.

7. **AC-7 — Performance** :
   - LCP ≤ **1.6 s** mobile.
   - CLS ≤ **0.05** (grid réservé même pendant skeleton).
   - Bundle delta ≤ **5 kB gzip** (filter bar + card + filtre logic client minimal).
   - Avatar : 96 px optimisé via `next/image`. Pour 10-20 avatars chargés à la fois, total ≤ 250 kB images.
   - Lazy loading sur les cards hors viewport.
   - SSR par défaut (pas de fetch côté client pour la liste initiale).

8. **AC-8 — Helpers** :
   - `lib/equipe/get-all-team-members.ts` :
     - Filtres `publicProfile=true`, `!archived`, `suspendedUntil IS NULL OR <= now`.
     - Sort par `ordreAffichage` ASC, `nom` ASC.
     - Cache `unstable_cache` 30 min tag `equipe:all`.
     - Invalidation : hook `afterChange` sur `Utilisateurs` quand un de ces champs change.
   - `lib/equipe/group-by-paroisse.ts` :
     - Helper pur qui prend la liste et retourne `Record<paroisseSlug, User[]>`.
     - Inclure key `__transverse` pour personnes sans paroisse mais EAP transverse.

9. **AC-9 — Tests** :
   - **Unit** `lib/equipe/get-all-team-members.test.ts` :
     - Filtre publicProfile.
     - Filtre archived.
     - Filtre suspension active.
     - Tri correct.
   - **Unit** `lib/equipe/group-by-paroisse.test.ts` :
     - Une personne sur 2 paroisses → 2 occurrences dans groupes (pas dans flat).
     - Personne sans paroisse → bucket __transverse.
   - **Component** `components/equipe/equipe-card.test.tsx` :
     - 3 personnes avec différentes config.
     - Chip paroisse cliquable indépendant (event isolated).
   - **Integration** `tests/integration/equipe-page.test.ts` :
     - GET `/equipe` → 200 + au moins 10 personnes (avec seed dev).
     - GET `/equipe?paroisse=bethleem` → liste filtrée.
     - GET `/equipe?categorie=pretre` → uniquement prêtres.
     - GET `/equipe?paroisse=bethleem&categorie=eap` → cross-filter.
   - **Playwright** `tests/e2e/equipe.spec.ts` :
     - Ouvrir `/equipe` → cards affichées.
     - Filtre paroisse change la liste sans full reload.
     - Filtre catégorie change la liste.
     - Cliquer card → arrive sur `/equipe/<slug>`.
     - Cliquer chip paroisse sur card → arrive sur `/paroisses/<slug>` (et non sur le profil).
     - axe AAA.
     - Test mobile + desktop.

10. **AC-10 — Seed data minimum** :
    - Cette story consomme les profils créés par story 7.9 + seed prod story 9.8.
    - **Dépendance** : pour que `/equipe` affiche 10 personnes, **au moins** 10 utilisateurs doivent avoir `publicProfile=true` au moment où cette story est validée.
    - **Plan B** : si la seed prod n'est pas complète, créer un seed dev `seeds/equipe-dev.ts` qui populate 10 utilisateurs fictifs avec photos placeholder. Ce seed est utilisé en preview Cloudflare pour validation visuelle, **pas** en prod.

11. **AC-11 — Documentation** :
    - `docs/architecture/equipe-trombinoscope.md` :
      - Structure de la page.
      - Logique de groupage par paroisse vs flat.
      - Politique filtres URL.
      - Procédure pour ajouter un membre (utilisateur set publicProfile=true).
      - Liens vers stories 7.9 et 9.8.

## Tasks / Subtasks

- [x] **Task 1 — Helpers** (AC #8)
  - [x] 1.1 `lib/equipe/get-all-team-members.ts`.
  - [x] 1.2 `lib/equipe/group-by-paroisse.ts`.
  - [x] 1.3 Cache tags + invalidation hook Payload (afterChange Utilisateurs).
  - [x] 1.4 Tests unit.

- [x] **Task 2 — Composants** (AC #3, #4, #5)
  - [x] 2.1 `components/equipe/equipe-card.tsx`.
  - [x] 2.2 `components/equipe/equipe-filter-bar.tsx` (sticky-top mobile).
  - [x] 2.3 `components/equipe/equipe-grid.tsx`.
  - [x] 2.4 `components/equipe/equipe-group-section.tsx`.
  - [x] 2.5 `components/equipe/equipe-empty-state.tsx`.

- [x] **Task 3 — Page** (AC #1, #2)
  - [x] 3.1 `app/(frontend)/equipe/page.tsx`.
  - [x] 3.2 `generateMetadata` + ItemList + Breadcrumb (story 7.5).
  - [x] 3.3 SSR + query parsing.

- [x] **Task 4 — Seed dev** (AC #10)
  - [x] 4.1 `scripts/seed-equipe-dev.ts` (10 fictifs, avatars saints).
  - [x] 4.2 Script `pnpm seed:equipe-dev` (idempotent — ne crée que si table count `publicProfile=true` < 10).

- [x] **Task 5 — Tests** (AC #9)
  - [x] 5.1 Unit helpers (4 cas).
  - [x] 5.2 Unit card (3 variants).
  - [x] 5.3 Integration (4 cas filtres).
  - [x] 5.4 Playwright + axe + cross-paroisse.

- [x] **Task 6 — Documentation** (AC #11)
  - [x] 6.1 `docs/architecture/equipe-trombinoscope.md`.

## Dev Notes

### HTML imbriqué : pattern card sans `<a>` dans `<a>`

```tsx
<article className="relative group">
  <Link href={`/equipe/${slug}`} className="block focus-visible:ring-2">
    <UserAvatar … />
    <h3>{nom}</h3>
    <p>{jobTitle}</p>
    {/* Chip paroisse positionnée en absolu, hors du Link parent */}
  </Link>
  {/* Pattern impossible si chip imbriqué : on positionne chip absolute par-dessus */}
  <Link
    href={`/paroisses/${paroisseSlug}`}
    className="absolute bottom-3 left-3 z-10"
    onClick={(e) => e.stopPropagation()}
  >
    <ParishChip … />
  </Link>
</article>
```

**Attention** : Next.js `<Link>` ne peut pas wrapper un autre `<Link>` HTML valide. Solution : sortir le 2e link du parent, positionner absolute. CSS gère le visuel.

### Sticky filter bar

```css
.filter-bar {
  position: sticky;
  top: 64px; /* under navbar */
  z-index: 40;
  background: var(--color-background);
}
```

Mobile : test que le sticky ne provoque pas double-scroll dans la navbar Liquid Glass.

### Filtrage côté client vs serveur

10-30 personnes max → tout SSR, filtrage **client** simple (état React local après hydratation). Si plus tard la liste explose (100+) → repenser. Pour cette story, simplicité priorisée.

### Pièges à éviter

- ❌ Ne **PAS** imbrique `<a>` dans `<a>` (HTML invalide, axe le flag).
- ❌ Ne **PAS** afficher dans le trombinoscope les profils `publicProfile=false` même si rôle = `pretre`.
- ❌ Ne **PAS** charger toutes les photos en `priority` (juste les 6 premières visibles).
- ❌ Ne **PAS** oublier le bucket "transverse" pour EAP sans paroisse fixe.
- ⚠️ Le seed dev ne doit JAMAIS exécuter en prod (`if (process.env.NODE_ENV === 'production') return`).
- ⚠️ Le filter bar sticky doit respecter `safe-area-inset` iOS.

### Project Structure Notes

```
app/(frontend)/equipe/page.tsx                     (nouveau)
components/equipe/
  equipe-card.tsx                                  (nouveau)
  equipe-filter-bar.tsx                            (nouveau, client)
  equipe-grid.tsx                                  (nouveau)
  equipe-group-section.tsx                         (nouveau)
  equipe-empty-state.tsx                           (nouveau)
lib/equipe/
  get-all-team-members.ts                          (nouveau)
  group-by-paroisse.ts                             (nouveau)
seeds/equipe-dev.ts                                (nouveau, dev only)
docs/architecture/equipe-trombinoscope.md          (nouveau)
tests/unit/lib/equipe/*.test.ts
tests/unit/components/equipe/*.test.tsx
tests/integration/equipe-page.test.ts
tests/e2e/equipe.spec.ts
```

### References

- [Source: Story 7.9] — collection étendue, slugs, route détail.
- [Source: Story 7.5] — ItemList helper.
- [Source: Story 7.6] — eap-preview embed sur page paroisse.
- [Source: Story 2.1] — ParishSelector réutilisé.
- [Source: Story 9.8] — seed prod NDE.

### Library/Framework Requirements

- Aucune nouvelle dépendance.

### Testing Requirements

- Vitest + Testing Library.
- Playwright Mobile + Desktop.
- axe AAA.
- Coverage ≥ **85 %** sur `lib/equipe/*`, `components/equipe/*`.

## Security Requirements

- **Anti-fuite** : seuls les profils `publicProfile=true` apparaissent.
- **Anti-cache poisoning** : query params validés liste blanche.
- **CSP** : pas de nouvelle source.
- **Privacy** : pas d'email/tel perso. Liens vers `/equipe/<slug>` (story 7.9 gère).

## Performance Budget

- LCP ≤ 1.6 s.
- CLS ≤ 0.05.
- Bundle ≤ 5 kB.
- Photos total ≤ 250 kB pour 10-20 avatars.

## Observability Requirements

- Pino logs :
  - `equipe.list_view` `{ filterParoisse?, filterCategorie?, count, durationMs }` (debug).
- Plausible :
  - `Equipe Page Viewed`.
  - `Equipe Filter Changed` `{ paroisse?, categorie? }`.
  - `Equipe Card Clicked` `{ slug }`.

## Quality Gates (Definition of Done)

**Code & Build**
- [ ] `pnpm lint` 0 erreur
- [ ] `pnpm typecheck` 0 erreur
- [ ] `pnpm build:cf` pass

**Tests & Coverage**
- [ ] `pnpm test` 100 % vert
- [ ] Coverage ≥ 85 %
- [ ] Tests cross-filtre + sans imbriqué `<a>`

**A11y**
- [ ] axe AAA 0 violation
- [ ] HTML valid (pas d'a-in-a)
- [ ] aria-live count après filtre
- [ ] Navigation clavier complète

**Performance**
- [ ] LCP ≤ 1.6 s
- [ ] CLS ≤ 0.05
- [ ] Bundle ≤ 5 kB

**Sécurité**
- [ ] publicProfile false → exclus
- [ ] Suspension respectée

**Architecture**
- [ ] `docs/architecture/equipe-trombinoscope.md` complet
- [ ] Helpers tested

**Données**
- [ ] Au moins 10 personnes affichées (seed dev OK)
- [ ] Sans doublon dans même section
- [ ] Bucket transverse fonctionnel

**Documentation**
- [ ] PR : capture trombinoscope mobile + desktop + 1 filtre paroisse + 1 filtre catégorie + empty state
- [ ] Story : Completion Notes / File List / Change Log

## Dev Agent Record

### Agent Model Used
_À remplir par Kimi 2.6_

### Debug Log References
_À remplir_

### Completion Notes List
- [x] Fichiers commités

### File List
**Nouveaux :**
- `lib/equipe/get-all-team-members.ts`
- `lib/equipe/group-by-paroisse.ts`
- `components/equipe/equipe-card.tsx`
- `components/equipe/equipe-filter-bar.tsx`
- `components/equipe/equipe-grid.tsx`
- `components/equipe/equipe-grid-client.tsx`
- `components/equipe/equipe-group-section.tsx`
- `components/equipe/equipe-empty-state.tsx`
- `app/(frontend)/equipe/page.tsx`
- `scripts/seed-equipe-dev.ts`
- `tests/unit/lib/equipe/get-all-team-members.test.ts`
- `tests/unit/lib/equipe/group-by-paroisse.test.ts`
- `tests/unit/components/equipe/equipe-card.test.tsx`
- `tests/integration/equipe-page.test.ts`
- `tests/e2e/equipe.spec.ts`
- `docs/architecture/equipe-trombinoscope.md`
**Modifiés :**
- `collections/Utilisateurs.ts` (cache invalidation hook afterChange)
- `package.json` (script seed:equipe-dev)
- `_bmad-output/implementation-artifacts/sprint-status.yaml`

### Review Findings
_À remplir lors de la revue Kimi 2.6_

## Change Log
- 2026-05-12 : Story créée pour Epic 7.
- 2026-05-12 : Implémentation complète — helpers, composants, page, tests, seed, docs.
