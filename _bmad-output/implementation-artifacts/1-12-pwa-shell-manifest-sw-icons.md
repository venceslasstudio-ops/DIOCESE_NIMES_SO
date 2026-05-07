# Story 1.12 : PWA shell — manifest, service worker, icônes, theme color

Status: ready-for-dev

## Story

En tant qu'**utilisateur mobile**,
je veux **pouvoir installer la webapp à l'écran d'accueil de mon iPhone ou Android, voir une icône native, démarrer en plein écran sans la barre du navigateur, et accéder à un cache offline minimal (lectures du jour + horaires + 5 dernières annonces)**,
afin que **j'utilise la PWA comme une vraie app et que je puisse consulter l'essentiel même sans connexion (église sans 4G)**.

## Acceptance Criteria

1. **AC-1** Le fichier `public/manifest.json` est conforme au standard PWA :
   - `name: "Paroisse Nîmes Sud-Ouest"`
   - `short_name: "Nîmes Sud-Ouest Catho"` (≤12 chars iOS-friendly)
   - `description`
   - `start_url: "/"`
   - `id: "/"`
   - `display: "standalone"`
   - `orientation: "portrait-primary"`
   - `theme_color: "#7A9E7E"`
   - `background_color: "#181C19"`
   - `lang: "fr"`
   - `dir: "ltr"`
   - `categories: ["lifestyle", "social"]`
   - `icons` : 8 tailles (48, 72, 96, 144, 168, 192, 512, 1024) PNG + maskable (192, 512)
   - `screenshots` : 2 (mobile + desktop) pour "Add to Home Screen" prompt
   - `shortcuts` : 4 raccourcis (Prier, Communauté, Sélection paroisse, Notifications)
2. **AC-2** Génération automatique des icônes PWA via `pwa-asset-generator` à partir d'un SVG source dérivé du logo diocèse :
   - SVG source dans `public/icons/source/icon.svg` (sera fourni — placeholder pour l'instant si pas dispo)
   - Script `pnpm icons:generate` qui génère toutes les tailles + splash screens iOS (15+ tailles)
   - Output dans `public/icons/`
3. **AC-3** Récupérer le logo diocèse depuis `https://www.nimes-catholique.fr/nouveau-logo-diocesain/` et l'adapter en :
   - Logo principal carré transparent (PNG + WebP)
   - Logo monogramme (pour favicon + petites tailles)
   - Variante "iOS-native" (rond avec marges d'icône iOS standard, fond doux du design Aura)
   - Stockés dans `Branding` (story 1.5) et `public/icons/`
4. **AC-4** Le service worker `public/sw.js` est :
   - Généré via Workbox (pattern recommandé) ou écrit à la main (light, ~150 lignes)
   - Stratégies de cache :
     - **App shell** (HTML, CSS, JS, fonts) : `CacheFirst` avec mise à jour en background
     - **Lectures du jour** (`/api/aelf/lectures`) : `StaleWhileRevalidate` TTL 24h
     - **Horaires de messe** (paroisses) : `StaleWhileRevalidate` TTL 24h
     - **5 dernières annonces** (`/api/feed/recent?limit=5`) : `StaleWhileRevalidate` TTL 1h
     - **Images** : `CacheFirst` max 50 Mo, expire 30 jours
     - **API calls dynamiques** : `NetworkFirst` avec timeout 3s, fallback cache
     - **Push** : event listener `'push'` (story 5.x)
   - Pré-cache (install) : app shell + manifest + icônes principales
5. **AC-5** **Page offline soignée** : `app/offline/page.tsx` accessible en cas de network failure totale, conforme à la DA Aura, propose les contenus disponibles offline (accueil, prier, sélecteur paroisse).
6. **AC-6** Détection du status réseau : hook `lib/pwa/useOnlineStatus.ts` qui retourne `online: boolean` + `effectiveType: '4g'|'3g'|...` (Network Information API). Banner persistant en haut quand offline.
7. **AC-7** Manifest meta tags dans `app/layout.tsx` :
   - `<link rel="manifest" href="/manifest.json" />`
   - `<meta name="theme-color" content="#7A9E7E" />`
   - `<meta name="apple-mobile-web-app-capable" content="yes" />`
   - `<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />`
   - `<meta name="apple-mobile-web-app-title" content="Nîmes Sud-Ouest Catho" />`
   - `<link rel="apple-touch-icon" sizes="180x180" href="/icons/apple-touch-icon-180.png" />`
   - 15+ splash screens iOS via `<link rel="apple-touch-startup-image" ... media="...">`
8. **AC-8** Le SW est enregistré au mount de l'app (`<ServiceWorkerRegister />` Client Component dans le root layout). Update prompt : si nouvelle version SW détectée, banner "Nouvelle version disponible — rafraîchir" avec bouton.
9. **AC-9** **Pas d'enregistrement SW en dev** (sauf via flag) — pour ne pas casser le HMR.
10. **AC-10** **Audit PWA Lighthouse** : score Installability ≥ 90, Best Practices ≥ 90, PWA passe tous les critères de base.
11. **AC-11** Test manuel installation :
    - Chrome Android → "Add to Home Screen" prompt apparaît, icône installée correcte
    - iOS Safari → "Ajouter à l'écran d'accueil" → icône + nom corrects, app démarre standalone
12. **AC-12** Test offline : couper la connexion → naviguer entre les onglets pré-chargés (Accueil, Prier) → contenu visible. `/communaute/calendrier` non pré-chargée → page offline.
13. **AC-13** **iOS PWA push readiness** : le manifest contient les hints permettant le push iOS 16.4+ (cf. AC-1). Le SW `'push'` event listener est stub-prêt (story 5.x l'implémentera).
14. **AC-14** Documentation `docs/pwa.md` : install steps user-facing, stratégies cache, troubleshooting.

## Tasks / Subtasks

- [ ] **Task 1 — Manifest** (AC: #1)
  - [ ] 1.1 Créer `public/manifest.json` avec tous les champs
  - [ ] 1.2 Référencer dans `app/layout.tsx` via `metadata.manifest = '/manifest.json'`

- [ ] **Task 2 — Logo & icônes** (AC: #2, #3)
  - [ ] 2.1 Récupérer le PDF/SVG logo diocèse depuis `https://www.nimes-catholique.fr/nouveau-logo-diocesain/` (consulter avec utilisateur si lien direct cassé)
  - [ ] 2.2 Adapter en SVG carré transparent (Inkscape ou Figma manuel — coordonner avec Samy)
  - [ ] 2.3 Variante "iOS native" : intégrer dans cercle avec fond design.md
  - [ ] 2.4 `pnpm add -D pwa-asset-generator`
  - [ ] 2.5 Script `pnpm icons:generate` :
    ```
    pwa-asset-generator public/icons/source/icon.svg public/icons \
      --background "#181C19" --opaque false \
      --manifest public/manifest.json --index app/layout.tsx \
      --favicon --maskable --type png --quality 95
    ```
  - [ ] 2.6 Vérifier toutes les tailles générées
  - [ ] 2.7 Commit les icônes générées (oui, grosses files, mais c'est l'OS de l'app)

- [ ] **Task 3 — Service Worker** (AC: #4, #5, #8, #9)
  - [ ] 3.1 Choix d'implémentation : `next-pwa` (legacy, pas Next 15-friendly), `@serwist/next` (recommandé Next 15), ou SW custom écrit main
  - [ ] 3.2 Recommandation : **Serwist** (`@serwist/next`)
  - [ ] 3.3 `pnpm add @serwist/next serwist`
  - [ ] 3.4 Créer `app/sw.ts` (Serwist pattern Next 15)
  - [ ] 3.5 Configurer Workbox runtime caching strategies (cf. AC-4)
  - [ ] 3.6 Disable en dev via `disable: process.env.NODE_ENV === 'development'`
  - [ ] 3.7 Build : Serwist génère `public/sw.js`

- [ ] **Task 4 — Offline page** (AC: #5)
  - [ ] 4.1 Créer `app/offline/page.tsx` (statique, pas de fetch)
  - [ ] 4.2 Précachée par Serwist via `precacheManifest`

- [ ] **Task 5 — Online status hook + banner** (AC: #6)
  - [ ] 5.1 Créer `lib/pwa/useOnlineStatus.ts`
  - [ ] 5.2 Listeners `online` / `offline` events
  - [ ] 5.3 Composant `<OfflineBanner />` (Client) monté dans le root layout

- [ ] **Task 6 — Meta tags layout** (AC: #7)
  - [ ] 6.1 Mettre à jour `app/layout.tsx` `metadata` Next.js
  - [ ] 6.2 Pour les splash screens iOS, utiliser `appleWebApp` metadata (Next 15) ou `<meta>` manuels

- [ ] **Task 7 — Service Worker registration** (AC: #8)
  - [ ] 7.1 Créer `components/pwa/sw-register.tsx` (Client) — enregistre le SW post-mount
  - [ ] 7.2 Détecte les updates via `registration.onupdatefound`
  - [ ] 7.3 Émet un event que `<UpdateBanner />` consomme

- [ ] **Task 8 — Audit & validation** (AC: #10, #11, #12, #13)
  - [ ] 8.1 Build prod : `pnpm build && pnpm start`
  - [ ] 8.2 Lighthouse audit en mode mobile
  - [ ] 8.3 Test manuel install Chrome Android (utiliser émulateur Chrome Android)
  - [ ] 8.4 Test manuel install iOS Safari (sur device réel)
  - [ ] 8.5 Test offline : DevTools → Network → Offline → naviguer

- [ ] **Task 9 — Documentation** (AC: #14)
  - [ ] 9.1 `docs/pwa.md`

## Dev Notes

### Pourquoi Serwist et pas next-pwa

- `next-pwa` n'est plus maintenu activement et a des issues avec Next 15 / App Router
- **Serwist** est le successeur officiel, support natif App Router
- API plus claire, TypeScript strict

### Stratégie cache détaillée

| Resource | Strategy | TTL | Max entries |
|----------|----------|-----|-------------|
| App shell | CacheFirst | ∞ | n/a |
| Static assets (CSS/JS) | StaleWhileRevalidate | 7d | n/a |
| Fonts | CacheFirst | 30d | 30 |
| Lectures AELF | StaleWhileRevalidate | 24h | 30 |
| Horaires paroisses | StaleWhileRevalidate | 24h | 5 |
| Annonces récentes | StaleWhileRevalidate | 1h | 20 |
| Images | CacheFirst | 30d | 100 (50Mo cap) |
| API dynamique | NetworkFirst (3s timeout) | 1h | 50 |

### iOS PWA push (readiness story 5.x)

Le manifest doit avoir :
- `name`, `id`, `start_url`, `display: standalone`, `icons` 192/512
- HTTPS obligatoire en prod
- iOS 16.4+ requis user-side
- L'app doit être installée à l'écran d'accueil (pas dans Safari)

Pour cette story, on prépare le terrain. Le `'push'` event listener du SW sera implémenté en story 5.x avec un test sur device iOS.

### Splash screens iOS

iOS demande des splash screens spécifiques par device (iPhone 14, iPad Pro, etc.). `pwa-asset-generator` les génère automatiquement.

### Pièges à éviter

- ❌ Ne **PAS** activer SW en dev (HMR cassé)
- ❌ Ne **PAS** pré-cacher des routes auth-protected (cookie pas dispo en SW context)
- ❌ Ne **PAS** mettre `start_url` avec query params (casse l'install)
- ❌ Ne **PAS** oublier `apple-mobile-web-app-status-bar-style` sinon la status bar iOS overlap le contenu
- ❌ Ne **PAS** servir le SW en cross-origin
- ❌ Ne **PAS** committer les icônes sans les optimiser (utiliser `imagemin` ou similaire)

### Project Structure Notes

```
public/
  manifest.json
  icons/
    source/icon.svg
    icon-48.png ... icon-1024.png
    apple-touch-icon-180.png
    apple-splash-*.png  (15+ splash screens)
    favicon.ico
  sw.js                    # généré par Serwist
app/
  sw.ts                    # source SW (Serwist)
  offline/page.tsx
components/pwa/
  sw-register.tsx
  offline-banner.tsx
  update-banner.tsx
lib/pwa/
  useOnlineStatus.ts
docs/pwa.md
```

### References

- [Source: .claude/architecture.md "Service Worker"]
- [Source: .claude/PRD.md NFR-03 (PWA)]
- Serwist : https://serwist.pages.dev/docs/next/getting-started
- pwa-asset-generator : https://github.com/elegantapp/pwa-asset-generator
- iOS PWA support : https://web.dev/articles/pwa-on-ios
- Web App Manifest : https://developer.mozilla.org/en-US/docs/Web/Manifest

### Library/Framework Requirements

- `@serwist/next@^9`, `serwist@^9`
- `pwa-asset-generator@^6` (dev)

### Testing Requirements

- Lighthouse PWA audit ≥ 90 (story 9.2 final)
- Test install device réel (story 9.10)

## Dev Agent Record

### Agent Model Used
### Debug Log References
### Completion Notes List
### File List
