# Story 1.11 : Zero-freeze tab navigation (prefetch + transitions)

Status: ready-for-dev

## Story

En tant qu'**utilisateur**,
je veux **changer d'onglet dans la navbar instantanément, sans flash blanc, sans freeze, et sans perdre le moindre frame**,
afin que **l'application se sente native — comparable à une app iOS/Android premium — et que l'expérience reste fluide même sur Android d'entrée de gamme**.

> **CONTRAINTE NON-NÉGOCIABLE** : Aucun freeze sur la navbar. Préchargement efficace de toutes les pages au moment de changer d'onglet. Cette contrainte conditionne l'adoption du produit.

## Acceptance Criteria

1. **AC-1** Tous les `<Link>` des onglets navbar ont `prefetch={true}` (default Next.js 15 — vérifier explicitement, ne pas désactiver).
2. **AC-2** Au mount du `<NavbarShell />`, **les 5 routes principales sont préchargées** en arrière-plan via `router.prefetch()` :
   - `/` (Accueil)
   - `/prier`
   - `/communaute`
   - `/notifications`
   - `/parametres`
   Le préchargement utilise `requestIdleCallback` (avec fallback `setTimeout 200ms`) pour ne pas concurrencer le first paint.
3. **AC-3** **View Transitions API** est activée (Next.js 15 supporte `viewTransition` depuis 15.x) avec `experimental.viewTransition: true` dans `next.config.mjs`. Les onglets utilisent `view-transition-name` pour la persistence visuelle.
4. **AC-4** Fallback : si l'API View Transitions n'est pas supportée (Firefox <128, Safari <17.5), on utilise un `useTransition()` React + animation CSS Tailwind (`transition-opacity`, durée 150ms, ease-in-out conforme design.md).
5. **AC-5** **Server Components partout où possible** : aucun onglet ne charge un Client Component lourd au top-level. Les données sont fetched côté server, sérialisées, et passées en props. Les Client Components sont feuille de l'arbre (interactions seulement).
6. **AC-6** **Streaming SSR** : chaque route définit un `loading.tsx` avec un skeleton conforme à la DA (Aura, Tailwind, no spinner brut). Le skeleton apparaît dans les 100ms et disparaît au stream du contenu.
7. **AC-7** Le Service Worker (story 1.12) **ne sert PAS le cache** pour la première requête de chaque route — uniquement pour les requêtes répétées (Network First avec fallback cache). Pour le préchargement on s'appuie sur HTTP/2 push + le navigateur.
8. **AC-8** **Aucune `useEffect` lourde** au top-level des composants page (qui causerait du freeze post-hydration). Les `useEffect` sont uniquement pour les listeners DOM, pas pour le data fetch.
9. **AC-9** **Aucune state global qui re-render la navbar** au changement de route. Le `NavbarShell` lit `usePathname()` mais utilise `useTransition` pour ne pas bloquer pendant la nav.
10. **AC-10** Test Playwright **performance** :
    - Mesurer Long Tasks (>50ms) pendant la navigation entre 2 onglets — cible : **0 long task sur le main thread**
    - Mesurer FPS de la navbar (via Performance API) pendant la transition — cible : **>= 55 fps**
    - Échec du test = bloquant pour merge
11. **AC-11** **HTTP cache headers** : pour les pages publiques, set `Cache-Control: public, s-maxage=60, stale-while-revalidate=600` (60s frais, 10min stale-revalidated). Configuré au niveau Next.js / Cloudflare Pages.
12. **AC-12** **Lazy import des composants lourds** : tout composant >50 KB gzip est chargé via `dynamic()` (sauf navbar). Audit avec bundle analyzer.
13. **AC-13** **Instantanéité visuelle** : le clic sur un onglet déclenche immédiatement la mise à jour de l'onglet actif (via `useOptimistic` ou un `useTransition` qui set `pending`), même si la page met 50ms à charger.
14. **AC-14** Documentation `docs/architecture/zero-freeze-navigation.md` qui détaille la stratégie + les pièges + les benchmarks attendus.

## Tasks / Subtasks

- [ ] **Task 1 — Prefetch on mount** (AC: #1, #2)
  - [ ] 1.1 Créer hook `lib/navbar/usePrefetchAllTabs.ts`
  - [ ] 1.2 Au mount NavbarShell, appeler `router.prefetch('/')`, `/prier`, etc. dans un `requestIdleCallback`
  - [ ] 1.3 Vérifier que les routes apparaissent dans Network tab DevTools avec priority Low

- [ ] **Task 2 — View Transitions** (AC: #3, #4)
  - [ ] 2.1 Activer `experimental.viewTransition: true` dans `next.config.mjs`
  - [ ] 2.2 Au `<main>` content, ajouter `style={{ viewTransitionName: 'page-content' }}`
  - [ ] 2.3 Définir `@view-transition` CSS dans `globals.css` avec `cubic-bezier(0.4, 0, 0.2, 1) 300ms` (cf. design.md motion)
  - [ ] 2.4 Détection support : `if ('startViewTransition' in document)` else fallback useTransition

- [ ] **Task 3 — Server Components & loading skeletons** (AC: #5, #6)
  - [ ] 3.1 Créer `app/(frontend)/loading.tsx` (skeleton générique)
  - [ ] 3.2 Créer skeleton spécifique pour chaque tab (vide pour cette story, remplis quand les onglets seront codés en epic 2-7) — placeholders conformes Aura
  - [ ] 3.3 Vérifier avec React DevTools Profiler : 0 client component au top de la home

- [ ] **Task 4 — Optimistic active tab** (AC: #13)
  - [ ] 4.1 Dans `<NavbarShell />`, utiliser `useOptimistic` ou local state qui set `activeTab` immédiatement au clic
  - [ ] 4.2 Synchronisé ensuite avec `usePathname` (qui peut arriver 50ms plus tard)

- [ ] **Task 5 — Cache headers** (AC: #11)
  - [ ] 5.1 Configurer `next.config.mjs` `headers()` pour les routes frontend
  - [ ] 5.2 Vérifier que Cloudflare Pages respecte (cache via Cloudflare Cache API en story 1.13)

- [ ] **Task 6 — Bundle audit** (AC: #12)
  - [ ] 6.1 `pnpm build:analyze`
  - [ ] 6.2 Identifier les composants > 50 KB gzip
  - [ ] 6.3 Pour chaque, décider : `dynamic()` lazy load OU optimisation OU split en plusieurs chunks

- [ ] **Task 7 — Test Playwright performance** (AC: #10)
  - [ ] 7.1 Créer `tests/e2e/navbar-perf.spec.ts`
  - [ ] 7.2 Utiliser Playwright `page.evaluate()` pour mesurer `PerformanceObserver` longtask entries pendant la nav
  - [ ] 7.3 Assert : 0 long task > 50ms
  - [ ] 7.4 Mesurer fps navbar (via raf delta)
  - [ ] 7.5 Run sur 3 navigateurs Chromium/WebKit/Firefox + mobile emulation Android

- [ ] **Task 8 — Documentation** (AC: #14)
  - [ ] 8.1 `docs/architecture/zero-freeze-navigation.md`
  - [ ] 8.2 Inclure : diagramme du flow, liste des optimisations, benchmarks, pièges

## Dev Notes

### Stratégie multi-couches "zero freeze"

```
Couche 1: <Link prefetch>          → HTML pré-chargé en hover/visible
Couche 2: router.prefetch on mount → Toutes les routes en cache au boot
Couche 3: Server Components       → 0 JS hydration sur navigation
Couche 4: Streaming SSR + Suspense → contenu pop progressivement
Couche 5: View Transitions API    → transition GPU au changement
Couche 6: useOptimistic active tab → feedback UI immédiat
Couche 7: HTTP/CDN cache         → 2ème visite = 0ms
```

### View Transitions API (Next.js 15)

```ts
// next.config.mjs
export default {
  experimental: {
    viewTransition: true,
  },
}
```

```tsx
// app/(frontend)/layout.tsx
<main style={{ viewTransitionName: 'page-content' }}>
  {children}
</main>
```

```css
/* globals.css */
@view-transition {
  navigation: auto;
}

::view-transition-old(page-content),
::view-transition-new(page-content) {
  animation-duration: 300ms;
  animation-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
}
```

### Pourquoi pas un router custom

Tentation : utiliser `react-router` ou un wrapper. **Non** — Next.js App Router gère déjà tout ça. Ajouter une couche, c'est ajouter du JS, c'est ralentir.

### Pourquoi `useOptimistic` pour l'onglet actif

Sans optimistic update, l'utilisateur clique → 50-200ms de "rien" → l'onglet bouge. Avec `useOptimistic`, l'onglet bouge immédiatement et la nav réelle se finalise en arrière-plan.

```tsx
const [optimisticPath, setOptimisticPath] = useOptimistic(pathname)
const handleClick = (href) => {
  setOptimisticPath(href)
  router.push(href)
}
```

### Pièges à éviter (sources classiques de freeze)

- ❌ **Heavy hydration** : un Client Component `RootLayout` gigantesque (ex. avec un context provider qui re-render tout) = freeze garanti. Garder le root layout en Server Component.
- ❌ **`useEffect` in Server Components** : impossible mais erreur classique.
- ❌ **Setting state pendant render** : warnings React + freeze possible.
- ❌ **Synchronous expensive computation** : tout calcul lourd doit être async ou en Web Worker.
- ❌ **Polyfills lourds chargés en eager** : utiliser `dynamic({ ssr: false })`.
- ❌ **Listeners scroll/resize sans throttle** : utiliser `requestAnimationFrame`.

### Performance budget

| Métrique | Cible |
|----------|-------|
| Time to navigation visible | < 100ms |
| First content paint after click | < 200ms |
| Long tasks during nav | 0 |
| FPS navbar during transition | ≥ 55 |
| Bundle size first load | < 200 KB gzip |

### Project Structure Notes

```
lib/navbar/
  usePrefetchAllTabs.ts
  useViewTransition.ts        # wrapper helper

app/(frontend)/
  loading.tsx                 # skeleton générique

tests/e2e/
  navbar-perf.spec.ts

docs/architecture/zero-freeze-navigation.md
```

### Previous Story Intelligence

- Story 1.10 a posé le `<NavbarShell />` racine. Cette story **étend** son comportement (prefetch on mount, optimistic active tab).
- Si le bundle navbar dépasse 30 KB après cette story, refactorer plutôt que désactiver.

### References

- [Source: User-defined: "AUCUN FREEZE SUR LA NAVBAR PRÉCHARGEMENT EFFICACE DE TOUTES LES PAGES AU MOMENT DE CHANGER D'ONGLET DE LA NAVBAR non négociable"]
- [Source: .claude/CLAUDE.md "Performance (CRITIQUE)"]
- [Source: .claude/architecture.md "ADR-04"]
- Next.js 15 view transitions : https://nextjs.org/blog/next-15
- View Transitions API : https://developer.mozilla.org/en-US/docs/Web/API/View_Transitions_API
- React 19 useOptimistic : https://react.dev/reference/react/useOptimistic

### Library/Framework Requirements

- Aucune nouvelle dep (Next.js 15 + React 19 nous donnent tout)

### Testing Requirements

- **Critique** : test Playwright perf doit passer (Task 7) — bloquant.
- Test additionnel : Lighthouse mobile sur la home navigant entre 5 onglets, score >90 (story 9.2 final).

## Dev Agent Record

### Agent Model Used
### Debug Log References
### Completion Notes List
### File List
