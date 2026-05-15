# Zero-freeze tab navigation

> Story 1.11. Contrainte non-négociable : **aucun freeze** sur la navbar pendant la navigation entre onglets, même sur Android entrée de gamme.

## Stratégie multi-couches

```
Couche 1: <Link prefetch>            HTML pré-chargé en hover/visible
Couche 2: router.prefetch on mount   Toutes les routes en cache au boot
Couche 3: Server Components          0 JS hydration sur navigation
Couche 4: Streaming SSR + Suspense   Contenu pop progressivement
Couche 5: View Transitions API       Transition GPU au changement de page
Couche 6: useOptimistic active tab   Feedback UI immédiat
Couche 7: HTTP/CDN cache             2ème visite = 0 ms
```

Chaque couche couvre une faille classique de la navigation :

| #   | Couche                                               | Contre quel problème            |
| --- | ---------------------------------------------------- | ------------------------------- |
| 1   | `prefetch` (default Next 15)                         | Première nav lente              |
| 2   | `router.prefetch` on mount via `requestIdleCallback` | Latence au 1er clic post-boot   |
| 3   | Server Components                                    | Hydration freeze                |
| 4   | Streaming + `loading.tsx`                            | Flash blanc / spinner brut      |
| 5   | View Transitions API                                 | Saut de layout entre routes     |
| 6   | `useOptimistic` + `useTransition`                    | Délai onglet actif (50–200 ms)  |
| 7   | `Cache-Control: s-maxage=60, swr=600`                | Re-fetch inutile en 2ème visite |

## Fichiers concernés

| Fichier                              | Rôle                                                            |
| ------------------------------------ | --------------------------------------------------------------- |
| `lib/navbar/usePrefetchAllTabs.ts`   | Hook : `router.prefetch` des 5 routes en `requestIdleCallback`  |
| `components/navbar/navbar-shell.tsx` | `useOptimistic` + `useTransition` pour l'onglet actif           |
| `app/(frontend)/loading.tsx`         | Skeleton générique conforme Aura                                |
| `app/(frontend)/layout.tsx`          | `style={{ viewTransitionName: 'page-content' }}` sur `<main>`   |
| `app/globals.css`                    | `@view-transition { navigation: auto }` + animations 300ms      |
| `next.config.ts`                     | `experimental.viewTransition: true` + `headers()` cache-control |

## Détection View Transitions

Next.js 15 active la nav transition via `experimental.viewTransition: true`. Le runtime Next utilise `document.startViewTransition` quand disponible (Chromium 111+, Safari 18+). Sur Firefox <128 ou Safari <17.5, Next dégrade automatiquement vers une transition CSS classique sans crash.

Le `useTransition()` React 19 (déjà en place dans `NavbarShell`) joue le rôle de fallback applicatif : il marque la nav comme `pending` et permet à React de batcher les renders sans bloquer.

## Optimistic active tab

```tsx
const [optimisticPath, setOptimisticPath] = useOptimistic(pathname ?? '/')
const [, startTransition] = useTransition()

// Au click:
startTransition(() => setOptimisticPath(href))
// Le <Link> déclenche la nav réelle. usePathname() reviendra a la nouvelle valeur
// 50-200ms plus tard ; useOptimistic bascule automatiquement quand pathname change.
```

Résultat : l'onglet actif se déplace au clic, **avant** que la nouvelle page ne soit chargée. L'utilisateur voit un feedback immédiat.

## Cache headers

```ts
async headers() {
  return [
    {
      source: '/((?!admin|api|_next).*)',
      headers: [{ key: 'Cache-Control', value: 'public, s-maxage=60, stale-while-revalidate=600' }],
    },
  ]
}
```

- **Frais 60s** sur le CDN (Cloudflare Pages, story 1.13).
- **Stale-while-revalidate 10 min** : on sert le cache, on revalide en arrière-plan.
- Exclusions : `/admin` (Payload, dynamique), `/api/*` (logique métier), `/_next/*` (déjà géré par Next).

## Pièges connus (sources classiques de freeze)

- ❌ Heavy hydration : un Client Component RootLayout gigantesque (context provider qui re-render tout) → freeze garanti. Garder le root layout en Server Component.
- ❌ `useEffect` lourde au top-level d'une page → bloque le main thread post-hydration.
- ❌ `setState` pendant render → warnings React + freeze possible.
- ❌ Calcul synchrone coûteux → tout doit être async ou en Web Worker.
- ❌ Polyfills lourds chargés en eager → utiliser `dynamic({ ssr: false })`.
- ❌ Listeners `scroll` / `resize` sans throttle → utiliser `requestAnimationFrame`.

## Performance budget

| Métrique                        | Cible         |
| ------------------------------- | ------------- |
| Time to navigation visible      | < 100 ms      |
| First content paint after click | < 200 ms      |
| Long tasks during nav (>50ms)   | **0**         |
| FPS navbar during transition    | ≥ 55          |
| Bundle size first load          | < 200 KB gzip |

Ces seuils seront vérifiés en CI par le test Playwright `tests/e2e/navbar-perf.spec.ts` (story 1.15 met en place le runner Playwright ; le spec lui-même est ajouté par 1.18 puis renforcé par 9.2).

## Évolutions

- **Story 1.13** : Cloudflare Cache API alignée sur ces headers + purge sur publish.
- **Story 1.15** : framework Playwright + `tests/e2e/navbar-perf.spec.ts`.
- **Story 9.2** : audit Lighthouse mobile complet, score >90.

## Tests à ajouter (suivi 1.15 / 1.18)

```ts
// tests/e2e/navbar-perf.spec.ts (squelette pour 1.15+)
test('zero long task during tab navigation', async ({ page }) => {
  await page.goto('/')
  const longTasks = await page.evaluate(async () => {
    const tasks: number[] = []
    const obs = new PerformanceObserver((list) => {
      for (const e of list.getEntries()) tasks.push(e.duration)
    })
    obs.observe({ type: 'longtask', buffered: true })
    document.querySelector<HTMLAnchorElement>('a[href="/prier"]')?.click()
    await new Promise((r) => setTimeout(r, 1000))
    obs.disconnect()
    return tasks
  })
  expect(longTasks.filter((d) => d > 50)).toHaveLength(0)
})
```
