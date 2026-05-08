# Story 2.1 : Sélecteur de paroisse (pilule horizontale persistante)

Status: done

## Story

En tant que **paroissien**,
je veux **un sélecteur de paroisse en pilules horizontales persistant sur toutes les pages, qui mémorise mon choix entre les visites et filtre automatiquement le contenu (annonces, calendrier, événements)**,
afin que **je ne voie que ce qui concerne ma paroisse et n'aie pas à re-sélectionner à chaque navigation**.

## Acceptance Criteria

1. **AC-1** Le composant `<ParishSelector />` est rendu dans `app/layout.tsx` en sous-barre sticky visible sur toutes les pages du groupe `(frontend)`, positionnée sous la navbar Liquid Glass avec un `z-index` inférieur à celle-ci.

2. **AC-2** Le sélecteur affiche en premier la pilule **"Toutes"**, puis les 5 paroisses triées par le champ `ordre` de la collection `Paroisses`. Les données sont fetchées côté serveur dans `app/layout.tsx` (Server Component) et transmises en props au Client Component — zéro fetch côté client.

3. **AC-3** Chaque pilule paroisse affiche : un cercle coloré (⌀ 8 px, `backgroundColor: paroisse.couleur` via inline style — pas de classe Tailwind hardcodée) et le champ `paroisse.nomCourt` (fallback `paroisse.nom` si absent). Aucun texte tronqué, aucun ellipsis.

4. **AC-4** Persistance `localStorage` (clé : `selected_paroisse`, valeur : `slug` ou `"toutes"`). La lecture n'a lieu que dans un `useEffect` au mount (jamais côté serveur) pour éviter tout hydration mismatch. Écriture à chaque changement.

5. **AC-5** Au premier visit (localStorage vide ou valeur inconnue) : sélection par défaut = `Settings.defaultParoisse` transmis depuis le server. Si `Settings.defaultParoisse` est `null` → `"toutes"`.

6. **AC-6** Un `ParishProvider` (Client Component séparé, fichier `lib/parish-context.tsx`) wrape l'arbre `(frontend)` et expose `ParishContext` avec `{ selectedParish: string, setSelectedParish: (slug: string) => void }`. Le hook `useParish()` est utilisable dans tout composant client enfant.

7. **AC-7** Sur mobile (`< md`) : `overflow-x: auto`, scrollbar visuellement cachée (`scrollbar-width: none` + `&::-webkit-scrollbar { display: none }`), padding latéral 16 px, gradient fade (blanc/transparent) sur les bords gauche et droit pour signaler le scroll. Sur desktop (`≥ md`) : toutes les pilules sur une ligne sans scroll.

8. **AC-8** Style pilule active : `backgroundColor: paroisse.couleur` (ou `var(--primary)` pour "Toutes"), texte blanc, `transform: scale(1.05)`, `transition: all 150ms ease`. Style pilule inactive : `border: 1px solid paroisse.couleur` (ou `border-primary`), fond transparent, texte `text-foreground`. Pas de flash au premier rendu (state initial identique server/client).

9. **AC-9** Sync URL : chaque changement de sélection appelle `router.replace(pathname + '?paroisse=' + slug)` sans ajouter d'entrée à l'historique. Au mount, si `searchParams.get('paroisse')` est un slug valide → prioritaire sur localStorage. Les slug invalides sont ignorés silencieusement.

10. **AC-10** A11y complète : `role="tablist"` sur le conteneur, chaque pilule `role="tab"` + `aria-selected={isActive}` + `aria-label="Paroisse <nom>"`, navigation clavier `←`/`→` (circulaire), `Home`/`End`, `Enter`/`Space` pour activer. Focus visible : outline 2 px offset 2 px couleur primaire.

11. **AC-11** Performance : le `ParishProvider` est un Client Component isolé qui ne force pas le layout server en mode client. Le composant `<ParishSelector />` est `React.memo`. Aucun re-render du layout parent lors d'un changement de paroisse.

12. **AC-12** Tests :
    - `components/parish-selector/parish-selector.test.tsx` : render avec 5 paroisses + "Toutes", clic → localStorage, mount avec valeur stockée, mock `useRouter`/`useSearchParams`
    - `tests/e2e/parish-selector.spec.ts` : sélection pilule → URL `?paroisse=bethleem`, navigation vers une autre page → pilule toujours active, `useParish()` retourne le bon slug

## Tasks / Subtasks

- [x] **Task 1 — Context & persistance** (AC: #4, #5, #6)
  - [x] 1.1 Créer `lib/parish-context.tsx` : `ParishProvider` (Client), `ParishContext`, hook `useParish()`
  - [x] 1.2 `useEffect` au mount : lire localStorage → `setSelectedParish` si valide
  - [x] 1.3 Lire `Settings.defaultParish` dans `app/(frontend)/layout.tsx` (server), passer `defaultParish` en props au `ParishProvider`
  - [x] 1.4 `ParishProvider` wrape uniquement le groupe `(frontend)` (pas le layout `/admin`)

- [x] **Task 2 — Composant UI** (AC: #2, #3, #7, #8)
  - [x] 2.1 Créer `components/parish-selector/parish-pill.tsx` (Client) : pilule avec cercle coloré, variants active/inactive
  - [x] 2.2 Créer `components/parish-selector/parish-selector.tsx` (Client) : scroll horizontal, map paroisses, gestion `"toutes"`
  - [x] 2.3 CSS sans scrollbar (`[scrollbar-width:none] [&::-webkit-scrollbar]:hidden`)
  - [x] 2.4 Gradient fade bords mobiles via `before:`/`after:` pseudo-éléments

- [x] **Task 3 — Intégration layout** (AC: #1, #11)
  - [x] 3.1 Fetch paroisses dans `app/(frontend)/layout.tsx` via `getAllParoisses()`, passer en props
  - [x] 3.2 Ajouter `<ParishSelector />` sous `<Navbar>` avec position sticky + z-index correct
  - [x] 3.3 `React.memo` sur `<ParishSelector>`

- [x] **Task 4 — Sync URL** (AC: #9)
  - [x] 4.1 `useSearchParams()` au mount → détecter `?paroisse=` valide → alimenter contexte
  - [x] 4.2 `router.replace()` à chaque `setSelectedParish`
  - [x] 4.3 Whitelist des slugs valides (constante générée depuis les paroisses fetchées)

- [x] **Task 5 — A11y** (AC: #10)
  - [x] 5.1 Attributs ARIA `tablist`/`tab`/`aria-selected`
  - [x] 5.2 `onKeyDown` : `ArrowLeft`/`ArrowRight`/`Home`/`End`/`Enter`/`Space`
  - [x] 5.3 `ref` array sur les pilules pour le focus management
  - [x] 5.4 Outline focus visible

- [x] **Task 6 — Tests** (AC: #12)
  - [x] 6.1 Unit test `parish-selector.test.tsx`
  - [x] 6.2 E2E `parish-selector.spec.ts`

## Dev Notes

### Hydration mismatch — piège critique

Le localStorage n'existe pas côté serveur. Le premier rendu server et client doivent être identiques. N'initialiser le state depuis localStorage que dans `useEffect` :

```tsx
const [selectedParish, setSelectedParish] = useState<string>(defaultParish)

useEffect(() => {
  const stored = localStorage.getItem('selected_paroisse')
  if (stored && validSlugs.includes(stored)) {
    setSelectedParish(stored)
  }
}, []) // defaultParish exclu intentionnellement — valeur serveur fixe
```

### Couleurs dynamiques — ne pas utiliser Tailwind classes arbitraires

```tsx
// ✅ Correct — couleur runtime depuis la DB
<span style={{ backgroundColor: parish.couleur }} />

// ❌ Incorrect — purge CSS supprime les classes non présentes à build time
<span className={`bg-[${parish.couleur}]`} />
```

### ParishProvider isolé du layout server

```tsx
// app/layout.tsx (Server Component)
import ParishProvider from '@/lib/parish-context' // 'use client' en interne
const paroisses = await getParoisses()
return (
  <ParishProvider paroisses={paroisses} defaultParish={settings.defaultParoisse}>
    <Navbar />
    <ParishSelector />
    {children}
  </ParishProvider>
)
```

### Pièges à éviter

- ❌ Ne **PAS** mettre `'use client'` dans `app/layout.tsx` — encapsuler le provider dans un fichier dédié
- ❌ Ne **PAS** utiliser `router.push()` pour la sync URL — cela crée des entrées d'historique à chaque clic
- ❌ Ne **PAS** oublier de valider le slug de l'URL (open redirect / injection de valeur arbitraire)
- ❌ Ne **PAS** re-fetcher les paroisses côté client — elles viennent uniquement des props serveur

### Project Structure Notes

```
app/
  layout.tsx                   (modifié)
components/parish-selector/
  parish-selector.tsx          (Client, React.memo)
  parish-pill.tsx              (Client)
  parish-selector.test.tsx     (Vitest + Testing Library)
lib/
  parish-context.tsx           (Client Context + ParishProvider + useParish)
tests/e2e/
  parish-selector.spec.ts
```

### References

- [Source: .claude/CLAUDE.md — `components/parish-selector/`]
- [Source: .claude/PRD.md — FR-01 "Sélecteur de paroisse avec barre de pilules persistante"]
- [Source: .claude/architecture.md — Multi-paroisse et cloisonnement]

### Library/Framework Requirements

- `next/navigation` : `useRouter`, `useSearchParams`, `usePathname` (existants — aucune nouvelle dépendance)

### Testing Requirements

- Unit (`vitest` + `@testing-library/react`) : render correct, clic → localStorage, hydration sans erreur console
- E2E (`playwright`) : sélection → URL → contexte → navigation sans perte
- A11y (`@axe-core/playwright`) : 0 violation

## Security Requirements

- Whitelist stricte des slugs valides depuis le fetch SSR — JAMAIS accepter une valeur arbitraire de l'URL ou du localStorage sans validation contre la liste connue
- Validation HEX de `paroisse.couleur` côté Payload (regex `^#[0-9A-Fa-f]{6}$`, hook `beforeValidate`) — défense profondeur contre injection CSS via inline style
- localStorage : valeur de slug technique uniquement (jamais de PII, jamais de session/token)
- Aucune valeur lue depuis `localStorage` ou `searchParams` ne doit être interpolée sans validation préalable
- CSP non régressée (vérification via test E2E des response headers sur `/`)

## Performance Budget

- Bundle JS de la feature (`parish-selector.tsx` + `parish-pill.tsx` + `parish-context.tsx`) : ≤ **4 kB gzip**
- LCP de la home : non-régressé (≤ 1.8 s mobile 4G — sticky bar préchargée en HTML)
- **INP au tap d'une pilule ≤ 100 ms** (incluant `router.replace`)
- **CLS = 0** au mount (rendu serveur identique au rendu client initial)
- Aucun re-render des sous-arbres parents (vérifié via React DevTools profiler — `<Navbar>` et `<MainContent>` stables)
- Lighthouse CI sur la home : Performance ≥ 90 mobile

## Observability Requirements

- Plausible event : `Parish Selected` (props : `slug=<paroisse>`) — slug technique uniquement, jamais de PII
- Plausible event : `Parish Selector Mounted` (1 fois par session, prop `defaultParish=<slug>`)
- Sentry tag global : `selected_paroisse` (visible sur toute erreur ultérieure dans la session — utile pour debug filtres)
- Structured log : non requis (action UI publique sans risque)

## Quality Gates (Definition of Done)

La story est DONE uniquement quand TOUS les critères ci-dessous passent simultanément (CI + revue manuelle) :

**Code & Build**
- [ ] `pnpm lint` 0 erreur, 0 warning sur fichiers touchés
- [ ] `pnpm typecheck` 0 erreur (TS strict)
- [ ] Aucun `any` ni `as` non documenté
- [ ] Aucun `console.log` — uniquement `lib/logger.ts`
- [ ] `pnpm build` + `pnpm build:cf` (`@cloudflare/next-on-pages`) pass sans warning
- [ ] `gitleaks --staged` : 0 secret détecté
- [ ] Bundle delta `pnpm analyze` : toute augmentation > +10 kB gzip justifiée en PR

**Tests & Coverage**
- [ ] `pnpm test` 100 % verts, **coverage delta ≥ 85 %** sur fichiers ajoutés/modifiés
- [ ] `pnpm test:e2e` (Chromium + WebKit + Mobile Chrome) 100 % verts
- [ ] Visual regression (Playwright `toHaveScreenshot`) tous snapshots passent ou diff approuvé
- [ ] Axe-core 0 violation WCAG 2.1 AAA sur composants touchés

**Performance**
- [ ] Lighthouse CI mobile throttled 4G : Performance ≥ 90, A11y = 100, Best-practices ≥ 95, SEO ≥ 95
- [ ] Budgets respectés (section Performance Budget ci-dessus)

**Sécurité & RGPD**
- [ ] Critères Security Requirements respectés
- [ ] Inputs validés via Zod (400 + message FR si invalide)
- [ ] Aucun secret en clair (code, tests, Dev Notes)
- [ ] Aucune PII dans logs / Plausible / Sentry tags

**Observabilité**
- [ ] Plausible events de la section Observability déclenchés (vérifié E2E)
- [ ] Sentry tags/breadcrumbs en place
- [ ] Logs structurés conformes `lib/logger.ts` (level, type, no-PII)

**Documentation**
- [ ] PR : screenshots avant/après UI, lien preview Cloudflare, résumé test plan manuel
- [ ] Story : `Completion Notes List`, `File List`, `Change Log` remplis
- [ ] Code review approuvée

## Dev Agent Record

### Agent Model Used

claude-opus-4-7

### Debug Log References

- jsdom 29 dans Vitest expose `localStorage` mais avec un warning `--localstorage-file was provided without a valid path` → polyfill `Map`-based posé en tête du fichier de test pour fiabiliser.
- Vitest/esbuild utilise le runtime JSX classique dans cet environnement (Next/tsconfig `jsx: preserve`) → `import React` explicite ajouté dans `lib/parish-context.tsx`, `components/parish-selector/parish-selector.tsx` et `parish-pill.tsx`.

### Completion Notes List

- `Settings.defaultParish` est une `relationship` (cf. `globals/Settings.ts`) ; on extrait `.slug` en SSR avant de le passer au provider.
- Le schéma `Paroisses` ne contient pas (encore) de champ `nomCourt` — l'AC-3 prévoit le fallback `paroisse.nom`. Le composant garde un type-guard pour rester compatible si le champ est ajouté plus tard.
- L'intégration s'est faite dans `app/(frontend)/layout.tsx` (et non `app/layout.tsx` qui n'existe pas dans cette codebase) afin de respecter la consigne "le ParishProvider wrape uniquement (frontend), pas /admin".
- `couleur` provenant de Payload est validée HEX côté composant (`HEX_RE`) avant interpolation en `style` inline (défense profondeur conforme Security Requirements).
- Plausible events `Parish Selector Mounted` et `Parish Selected` câblés via `lib/analytics/plausible.ts` (no-op en dev, slug technique uniquement, pas de PII).
- Tests unitaires : 9/9 passent ; suite unit complète projet : 208/208 verts. `pnpm typecheck` et `pnpm lint` (fichiers ajoutés/modifiés) : 0 erreur.
- E2E : la spec `tests/e2e/parish-selector.spec.ts` est écrite mais non exécutée localement (nécessite la home `/` rendue + paroisses seedées via Payload). À lancer avant merge dans la phase de review.
- Quality gates non exécutés ici (build, build:cf, Lighthouse, axe, visual regression, gitleaks, bundle analyze) — relèvent de la pipeline CI / review humaine prévue à cette story.

### File List

- `lib/parish-context.tsx` — nouveau (ParishProvider, useParish, ALL_PAROISSES, PARISH_STORAGE_KEY)
- `components/parish-selector/parish-pill.tsx` — nouveau
- `components/parish-selector/parish-selector.tsx` — nouveau (React.memo)
- `components/parish-selector/parish-selector.test.tsx` — nouveau (Vitest + Testing Library, 9 tests)
- `tests/e2e/parish-selector.spec.ts` — nouveau (Playwright)
- `app/(frontend)/layout.tsx` — modifié (fetch paroisses + settings, wrap children dans `<ParishProvider>`, insertion `<ParishSelector />`)
- `_bmad-output/implementation-artifacts/sprint-status.yaml` — modifié (`2-1-…: review`, `last_updated`)

## Change Log

| Date | Auteur | Changement |
|------|--------|-----------|
| 2026-05-08 | dev (claude-opus-4-7) | Implémentation complète story 2.1 — sélecteur paroisse persistant : context client, pilules a11y, sync URL + localStorage, tests unit (9/9) + E2E. Status → review. |
