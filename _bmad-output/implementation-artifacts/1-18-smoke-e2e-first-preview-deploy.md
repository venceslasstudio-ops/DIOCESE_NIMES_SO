# Story 1.18 : Smoke E2E + premier déploiement preview

Status: ready-for-dev

## Story

En tant que **développeur principal**,
je veux **un test E2E "happy path" qui couvre les fonctionnalités critiques de l'epic 1 (navbar persistante, login, accès admin, healthcheck), exécuté en CI sur 3 navigateurs + mobile emulation, puis un premier déploiement preview Cloudflare Pages réussi avec URL accessible**,
afin que **je valide que tout l'epic 1 est cohérent end-to-end avant de passer aux epics 2-9, et que je dispose d'un environnement de démo partageable**.

## Acceptance Criteria

1. **AC-1** Test **`tests/e2e/smoke.spec.ts`** :
   - **Step 1** : Visit `/`. Vérifier : navbar visible, sélecteur paroisse présent (Bethléem par défaut), `<title>` correct, manifest référencé, theme-color meta présent.
   - **Step 2** : Naviguer onglet par onglet (Accueil → Prier → Communauté → Notifications → Paramètres). Pour chaque, vérifier : URL correcte, pas de freeze (Long Task = 0), navbar pas re-mounted (test data attribute `data-mounted-at` qui ne change pas), skeleton apparaît puis content.
   - **Step 3** : Visiter `/connexion`. Saisir email test → vérifier "Email envoyé".
   - **Step 4** : Generate Magic Link via Supabase admin → visiter URL → vérifier callback → vérifier redirect vers `/onboarding`.
   - **Step 5** : Compléter onboarding (sélectionner Bethléem, accepter CGU) → vérifier redirect vers `/`.
   - **Step 6** : Vérifier UserMenu visible avec email connecté.
   - **Step 7** : Visit `/admin` → vérifier 403 (utilisateur basique). Login en tant que super-admin → `/admin` accessible, dashboard Payload visible.
   - **Step 8** : `curl /api/health` → 200, `{ db: { ok: true }, payload: 'ok' }`.
   - **Step 9** : Logout → cookie supprimé, retour home.
2. **AC-2** **Multi-navigateur** : test exécuté sur Desktop Chrome, WebKit, Firefox, Mobile Chrome (Pixel 7), Mobile Safari (iPhone 14). Tous doivent passer.
3. **AC-3** **Mode prod build** : test exécuté sur `pnpm build && pnpm start` (pas dev mode, pour valider le bundle prod).
4. **AC-4** **Performance assertion** dans le smoke :
   - Naviguer entre 5 onglets, total long tasks (>50ms) sur main thread = 0
   - Bundle initial JS first load < 250 KB gzip (raisonnable pour Epic 1, optimisé en story 9.2)
   - LCP < 2.5s sur Mobile Chrome emulation
5. **AC-5** **A11y assertion** : run `@axe-core/playwright` sur chaque page → 0 violations critiques (warnings tolérés en epic 1, audit final story 9.3).
6. **AC-6** **Premier déploiement preview** :
   - Push une branche `feat/epic-1-complete`
   - PR ouvert
   - Workflow `ci.yml` passe (tous tests verts)
   - Workflow `preview.yml` deploie automatiquement
   - URL preview généré (`https://<sha>.<projet>.pages.dev`)
   - URL accessible : home charge, login fonctionne (avec Supabase prod ou staging), `/admin` ouvre, healthcheck OK
7. **AC-7** **Smoke test sur preview URL** :
   - Manuel : ouvrir l'URL dans Chrome desktop + Safari iOS device → vérifier rendu, navbar Liquid Glass, install PWA prompt
   - Automatisé : workflow `preview-smoke.yml` qui run le smoke E2E contre l'URL preview après deploy
8. **AC-8** **Validation Lighthouse mobile** sur preview URL :
   - Performance ≥ 80 (cible 90+ atteinte en story 9.2)
   - Accessibility ≥ 90
   - Best Practices ≥ 90
   - PWA passe Installability
   - SEO ≥ 80 (final 90+ story 9.x)
9. **AC-9** **Documentation `docs/runbooks/preview-deployment.md`** : comment ouvrir un PR, comment lire les logs, comment debug un échec preview.
10. **AC-10** **Smoke test pour développeur** : script `pnpm smoke` qui run un set de checks rapides (typecheck + lint + build + smoke E2E chrome only) en moins de 3 min.

## Tasks / Subtasks

- [ ] **Task 1 — Smoke E2E** (AC: #1, #2, #3, #4, #5)
  - [ ] 1.1 Créer `tests/e2e/smoke.spec.ts`
  - [ ] 1.2 Implémenter chaque step avec assertions
  - [ ] 1.3 Configurer `playwright.config.ts` pour run en mode prod build
  - [ ] 1.4 Performance assertions via `PerformanceObserver`
  - [ ] 1.5 a11y avec `@axe-core/playwright`
  - [ ] 1.6 `pnpm add -D @axe-core/playwright`

- [ ] **Task 2 — Branche feat/epic-1-complete** (AC: #6)
  - [ ] 2.1 Créer la branche
  - [ ] 2.2 Push
  - [ ] 2.3 Ouvrir PR
  - [ ] 2.4 Vérifier les workflows GitHub
  - [ ] 2.5 Si échec : itérer fix → push → re-vérifier

- [ ] **Task 3 — Smoke contre preview** (AC: #7)
  - [ ] 3.1 Manuel : ouvrir URL desktop + mobile
  - [ ] 3.2 Workflow `preview-smoke.yml` qui se déclenche après preview deploy
  - [ ] 3.3 Variable preview URL passée via `PLAYWRIGHT_BASE_URL`

- [ ] **Task 4 — Lighthouse audit** (AC: #8)
  - [ ] 4.1 `pnpm dlx unlighthouse --site <preview-url>` ou Lighthouse CI dans GHA
  - [ ] 4.2 Documenter scores
  - [ ] 4.3 Si échec score : analyser, ouvrir une issue plutôt que bloquer

- [ ] **Task 5 — Doc + dev smoke** (AC: #9, #10)
  - [ ] 5.1 `docs/runbooks/preview-deployment.md`
  - [ ] 5.2 Script `pnpm smoke` dans package.json (`tsc --noEmit && eslint . && next build && playwright test smoke --project=chromium`)

## Dev Notes

### Pourquoi un smoke complet en fin d'epic 1

C'est **le filet de sécurité** avant d'attaquer les Epics 2-9. Si le smoke échoue, on sait que la fondation a un problème. Ça vaut la peine de **dépenser une story complète** pour ça plutôt que de découvrir un problème en story 4.10.

### Performance assertion concrète

```ts
test('navigation 0 long task', async ({ page }) => {
  await page.goto('/')
  const longTasks: number[] = []
  await page.evaluate(() => {
    const obs = new PerformanceObserver((list) => {
      list.getEntries().forEach((entry) => (window as any).__longTasks.push(entry.duration))
    })
    ;(window as any).__longTasks = []
    obs.observe({ type: 'longtask', buffered: true })
  })
  for (const tab of ['/prier', '/communaute', '/notifications', '/parametres', '/']) {
    await page.click(`nav a[href="${tab}"]`)
    await page.waitForURL(tab)
  }
  const tasks = await page.evaluate(() => (window as any).__longTasks)
  expect(tasks.filter((d: number) => d > 50)).toHaveLength(0)
})
```

### Préparer la base de test en preview

L'URL preview pointe sur la DB Supabase prod (ou dédiée staging si on en provisionne une). Pour le smoke test, on crée un user de test dédié avec email de test. **Recommandation** : provisionner une 2nd Supabase project "staging" + DB séparée pour preview deploys, à faire en story 9.x.

Pour cette story, on accepte que le smoke contre preview utilise la DB prod (avec users de test marqués `nom: '[TEST]'` qu'on filtre des dashboards).

### Pièges à éviter

- ❌ Ne **PAS** mocker Supabase dans le smoke E2E — on teste l'intégration réelle
- ❌ Ne **PAS** ignorer un échec smoke "parce que ça marche en local" → fix avant merge
- ❌ Ne **PAS** déployer sur prod tant que preview pas validé manuel + auto

### References

- Lighthouse CI : https://github.com/GoogleChrome/lighthouse-ci
- Playwright performance API : https://playwright.dev/docs/api/class-page#page-evaluate

### Library/Framework Requirements

- `@axe-core/playwright@^4`
- Lighthouse via `unlighthouse` ou `lhci` CLI

### Testing Requirements

- Cette story EST le test ultime de l'Epic 1. Si elle passe, l'Epic 1 est done.

## Dev Agent Record

### Agent Model Used
### Debug Log References
### Completion Notes List
### File List
