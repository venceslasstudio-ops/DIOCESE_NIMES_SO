# Runbook — Déploiement preview & validation

## Vue d'ensemble

Chaque PR ouvre automatiquement un environnement preview sur **Cloudflare Pages** via le workflow `preview.yml`.  
L'URL suit le format : `https://<sha-court>.<project>.pages.dev`

---

## 1. Ouvrir une PR et déclencher le preview

```bash
# Depuis ta branche feature
git push origin feat/ma-feature

# Ouvrir la PR via gh CLI
gh pr create --title "feat: ma feature" --body "Description de la PR"
```

Le pipeline suit cet enchaînement :

```
push → CI (lint + typecheck + tests) → preview.yml → Cloudflare Pages
                                                   ↓
                                      preview-smoke.yml (smoke E2E)
```

Le bot commente l'URL preview sur la PR dès que le déploiement est terminé.

---

## 2. Lire les logs GitHub Actions

1. Ouvrir la PR sur GitHub
2. Cliquer sur **Checks** (onglet en haut de la PR)
3. Les jobs importants :
   - `CI / Lint` — vérification ESLint + Prettier
   - `CI / Typecheck` — TypeScript strict
   - `CI / Unit tests` — Vitest
   - `CI / E2E tests (Playwright)` — Chromium en mode prod build
   - `Preview Deploy / Build & deploy preview` — Cloudflare Pages
   - `Smoke E2E sur preview / Smoke E2E` — smoke contre l'URL preview

Pour voir les logs détaillés : cliquer sur un job → expand l'étape qui intéresse.

---

## 3. Debug d'un échec preview

### 3a. Build échoue (étape `Build for Cloudflare Pages`)

Causes fréquentes :

| Erreur                               | Solution                                                       |
| ------------------------------------ | -------------------------------------------------------------- |
| `ZodError: SUPABASE_PUBLISHABLE_KEY` | Secret manquant dans l'environnement "preview" de GitHub       |
| `Error: Cannot find module 'X'`      | Dépendance manquante — vérifier `pnpm install` local           |
| TypeScript error                     | `pnpm typecheck` local pour reproduire                         |
| `next-on-pages` crash                | Vérifier compatibilité edge runtime dans les routes concernées |

Pour vérifier les secrets configurés :
`GitHub → Settings → Secrets and variables → Actions → Environment: preview`

Secrets requis pour l'env preview :

- `PREVIEW_DATABASE_URL`
- `PREVIEW_PAYLOAD_SECRET`
- `PREVIEW_SUPABASE_URL`
- `PREVIEW_SUPABASE_PUBLISHABLE_KEY`
- `CLOUDFLARE_API_TOKEN`
- `CLOUDFLARE_ACCOUNT_ID`

### 3b. Déploiement Cloudflare échoue

```bash
# Reproduire localement
pnpm build:cf
# Puis tester avec wrangler
pnpm preview:cf
```

Consulter aussi : `docs/runbooks/cloudflare-limits.md`

### 3c. Smoke E2E échoue sur la preview

1. Ouvrir le rapport Playwright : **Actions → smoke-preview-report-{run-id}** (artifact uploadé)
2. Identifier le test en échec et le screenshot/trace associé
3. Reproductions locale :

```bash
# Contre l'URL preview directement
BASE_URL=https://<sha>.paroisse-nimes-sud-ouest.pages.dev \
  pnpm exec playwright test tests/e2e/smoke.spec.ts --project=chromium --headed
```

Causes fréquentes en smoke :

| Symptôme                 | Diagnostic                                                                                           |
| ------------------------ | ---------------------------------------------------------------------------------------------------- |
| `/api/health` → 503      | Supabase DB inaccessible depuis Cloudflare Workers — vérifier `PREVIEW_DATABASE_URL`                 |
| Login redirige en boucle | Supabase `SITE_URL` non configurée pour l'URL preview (voir `docs/runbooks/supabase-auth-bridge.md`) |
| Navbar invisible         | Erreur hydratation React — consulter les logs Cloudflare Pages                                       |
| a11y violations          | Ouvrir axe DevTools sur l'URL preview dans Chrome                                                    |

### 3d. Déclencher le smoke manuellement

Si le smoke ne s'est pas déclenché automatiquement :

```
GitHub → Actions → Smoke E2E sur preview → Run workflow
  → preview_url: https://<sha>.paroisse-nimes-sud-ouest.pages.dev
```

---

## 4. Audit Lighthouse sur la preview (AC-8)

### Méthode 1 — unlighthouse (recommandé pour une analyse rapide)

```bash
pnpm dlx unlighthouse --site https://<preview-url> --budget-path .lighthouserc.json
```

### Méthode 2 — Chrome DevTools (manuel)

1. Ouvrir l'URL preview dans Chrome
2. DevTools → Lighthouse → Mobile → Analyze
3. Scores cibles pour Epic 1 :
   - Performance ≥ 80 (cible finale 90+ en story 9.2)
   - Accessibility ≥ 90
   - Best Practices ≥ 90
   - SEO ≥ 80
   - PWA → Installability doit passer

### Méthode 3 — Lighthouse CI (automatisé)

Voir `.lighthouserc.json` à la racine pour la config des budgets.

```bash
# En local contre la preview
pnpm dlx @lhci/cli autorun --collect.url=https://<preview-url>
```

### Si un score est insuffisant

- **Performance < 80** : analyser le rapport Lighthouse → rubrique "Opportunities" → ouvrir une issue dédiée, ne pas bloquer le merge Epic 1 (optimisation story 9.2)
- **Accessibility < 90** : corriger avant merge (cf. `docs/runbooks/error-handling.md`)
- **PWA Installability** : vérifier `manifest.json` et HTTPS actif sur la preview

---

## 5. Validation manuelle sur device réel (AC-7)

Checklist à faire sur Chrome desktop + Safari iOS (iPhone ou simulateur) :

- [ ] Page `/` charge sans erreur 500
- [ ] Navbar Liquid Glass visible (ou fallback CSS sur Firefox/old Safari)
- [ ] Navigation entre les 5 onglets fluide, pas de freeze
- [ ] Page `/connexion` accessible, formulaire email présent
- [ ] Bannière "Install" PWA apparaît (Chrome desktop / iOS Safari)
- [ ] `/admin/login` accessible, formulaire Payload visible
- [ ] `/api/health` → 200 `{ ok: true }`
- [ ] Mode hors ligne : shell de l'app cache via service worker (tester avec DevTools → Network → Offline)

---

## 6. Scores Lighthouse documentés (à remplir après chaque preview)

| Date      | Commit                 | Performance | Accessibility | Best Practices | SEO | PWA |
| --------- | ---------------------- | ----------- | ------------- | -------------- | --- | --- |
| À remplir | `feat/epic-1-complete` | —           | —             | —              | —   | —   |

---

## Liens utiles

- [Cloudflare Pages Dashboard](https://dash.cloudflare.com) → Workers & Pages → paroisse-nimes-sud-ouest
- [GitHub Actions](https://github.com) → onglet Actions du repo
- Runbooks connexes : `cicd.md`, `cloudflare-limits.md`, `supabase-auth-bridge.md`
