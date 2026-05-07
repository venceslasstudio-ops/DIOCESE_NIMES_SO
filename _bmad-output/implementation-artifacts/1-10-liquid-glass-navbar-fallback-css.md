# Story 1.10 : Liquid Glass navbar (Clay Harmon) + fallback CSS + détection WebGL

Status: ready-for-dev

## Story

En tant qu'**utilisateur**,
je veux **une navbar avec un effet Liquid Glass (verre liquide animé) qui reste persistante entre les pages, **ne re-render JAMAIS**, et qui dégrade gracieusement en effet CSS sur les appareils sans WebGL ou GPU faible**,
afin que **l'expérience soit moderne, premium, et fluide partout — y compris sur les Android d'entrée de gamme et iOS Safari**.

## Acceptance Criteria

1. **AC-1** Le repo `clayharmon/webgl-liquid-glass` est intégré dans `components/navbar/liquid-glass/` (sources copiées sous Apache 2.0 ou licence du repo, attribution préservée dans `NOTICE.md`).
2. **AC-2** Le code WebGL est encapsulé dans un composant `<LiquidGlassCanvas />` :
   - `'use client'` avec montage **après hydratation** (pas SSR — WebGL n'a pas de meaning server-side)
   - Suspendu via `<Suspense>` avec un fallback statique en attendant le mount
   - Cleanup propre au démontage (`gl.deleteProgram`, `cancelAnimationFrame`, removeEventListener)
3. **AC-3** Détection des capacités GPU : helper `lib/navbar/detectWebgl.ts`
   - Crée un canvas test off-screen
   - Tente `getContext('webgl2')` puis `getContext('webgl')`
   - Lit `WEBGL_debug_renderer_info` pour heuristique GPU faible (mots-clés `swiftshader`, `software`, `llvmpipe`)
   - Retourne `'webgl' | 'webgl-low' | 'css-fallback'`
4. **AC-4** Composant `<NavbarShell />` (le composant racine) :
   - Décide entre `<LiquidGlassCanvas>` (webgl/webgl-low) et `<CssGlassFallback>` (css-fallback)
   - **Position fixe** : bottom mobile (h-16), left desktop (w-20, vertical)
   - 5 onglets : Accueil, Prier, Communauté, Notifications (badge), Paramètres
   - Aria-label sur chaque onglet, focus ring visible (outline `2px solid var(--color-primary)`)
   - Compatible touch + clavier (arrow keys)
5. **AC-5** **Fallback CSS** dans `<CssGlassFallback />` :
   - `backdrop-filter: blur(20px) saturate(180%)`
   - Background : `linear-gradient(135deg, rgba(122,158,126,0.12), rgba(74,99,77,0.05))`
   - Bordure top (mobile) ou right (desktop) : `1px solid rgba(225,229,223,0.1)`
   - Animation très légère (subtile pulse `motion-safe:` only)
   - Compatible Safari (`-webkit-backdrop-filter`)
6. **AC-6** **Navbar persistante** : déclarée dans `app/layout.tsx` (root layout), **JAMAIS** dans `(frontend)/layout.tsx`. Les changements de route ne provoquent pas son re-render. Validation Playwright story 1.18.
7. **AC-7** `prefers-reduced-motion` : si actif, désactiver l'animation WebGL (réduire à un effet statique flouté) ou désactiver l'animation CSS.
8. **AC-8** Performance :
   - WebGL canvas tourne à **60fps** sur Android entrée de gamme (GPU Adreno 308 cible)
   - Si la frame time dépasse 30ms 5 fois consécutives, le système bascule sur `css-fallback` au runtime
   - Bundle JS du LiquidGlass < 30 KB gzip (audit avec `next-bundle-analyzer`)
9. **AC-9** **Accessibilité** :
   - Focus visible (outline 3px primary)
   - `role="navigation"` sur le `<nav>`
   - Tous les onglets avec `aria-label` complet ("Accueil", "Prier — lectures du jour", etc.)
   - `aria-current="page"` sur l'onglet actif
   - Compatible lecteur d'écran (test VoiceOver iOS + TalkBack Android dans la story 9.3)
10. **AC-10** Theming : la couleur primary du fond glass utilise `--color-primary` (CSS variable). Si l'admin change `Branding.colorPrimaryOverride` (story 1.5), la navbar s'adapte sans rebuild.
11. **AC-11** Mode dark/light : la transparence et la teinte s'adaptent automatiquement au mode (via les CSS variables qui sont déjà inversées en story 1.2).
12. **AC-12** Test d'isolation : monter le composant `<NavbarShell />` dans Playwright Component Tests (story 1.15) et vérifier que naviguer ne le démonte pas.
13. **AC-13** **Critique : zero re-render** des onglets pendant la navigation. (Implémentation détaillée en story 1.11.)
14. **AC-14** Documenter dans `docs/components/navbar.md` la stack, les choix techniques, l'ADR pour ce composant central.

## Tasks / Subtasks

- [ ] **Task 1 — Intégrer le code clay harmon** (AC: #1)
  - [ ] 1.1 Cloner `https://github.com/clayharmon/webgl-liquid-glass` dans `vendor/webgl-liquid-glass/` ou copier les fichiers nécessaires dans `components/navbar/liquid-glass/`
  - [ ] 1.2 Adapter en TypeScript strict (rajouter types pour shaders, WebGL contexts)
  - [ ] 1.3 Ajouter `NOTICE.md` racine avec attribution + licence
  - [ ] 1.4 Lire le README du repo pour comprendre les paramètres exposés (rayon de blur, intensity, colorTint, etc.)

- [ ] **Task 2 — Détection WebGL** (AC: #3)
  - [ ] 2.1 Créer `lib/navbar/detectWebgl.ts`
  - [ ] 2.2 SSR-safe (utiliser `typeof window === 'undefined'` guard)
  - [ ] 2.3 Cache le résultat en module-level variable

- [ ] **Task 3 — Composant LiquidGlassCanvas** (AC: #2, #7, #8)
  - [ ] 3.1 Créer `components/navbar/liquid-glass-canvas.tsx` (`'use client'`)
  - [ ] 3.2 Initialiser canvas + WebGL context après mount
  - [ ] 3.3 Hooks : `useEffect` pour init, cleanup return ; `useMediaQuery('(prefers-reduced-motion: reduce)')` pour désactiver l'anim
  - [ ] 3.4 Auto-degrade : monitor `requestAnimationFrame` deltas, si > 30ms 5x consécutifs → setState fallback
  - [ ] 3.5 Pointer-reactive drift (cf. design.md "Interaction")

- [ ] **Task 4 — CssGlassFallback** (AC: #5)
  - [ ] 4.1 Créer `components/navbar/css-glass-fallback.tsx` (Server Component)
  - [ ] 4.2 Style via classes Tailwind + `style={{ backdropFilter: ... }}` pour Safari prefix

- [ ] **Task 5 — NavbarShell** (AC: #4, #6, #9, #10, #11)
  - [ ] 5.1 Créer `components/navbar/navbar-shell.tsx` (`'use client'` car Layout effect)
  - [ ] 5.2 Switch entre LiquidGlassCanvas et CssGlassFallback
  - [ ] 5.3 5 onglets via `next/link` avec icons (Solar icon set, cf. design.md)
  - [ ] 5.4 Position fixed bottom mobile, left desktop (Tailwind responsive)
  - [ ] 5.5 Badge notif counter (Client Component séparé, story 5.3)
  - [ ] 5.6 `aria-current="page"` via `usePathname()`
  - [ ] 5.7 Focus visible outline

- [ ] **Task 6 — Layout racine** (AC: #6)
  - [ ] 6.1 Modifier `app/layout.tsx` : ajouter `<NavbarShell />` après `{children}`
  - [ ] 6.2 Padding-bottom du `<main>` mobile pour éviter overlap (`pb-16 md:pb-0 md:pl-20`)

- [ ] **Task 7 — Bundle audit** (AC: #8)
  - [ ] 7.1 `pnpm add -D @next/bundle-analyzer`
  - [ ] 7.2 `pnpm build:analyze` script
  - [ ] 7.3 Vérifier LiquidGlass < 30 KB gzip ; si dépasse, lazy-load avec `dynamic({ ssr: false })`

- [ ] **Task 8 — Documentation** (AC: #14)
  - [ ] 8.1 `docs/components/navbar.md` : ADR (pourquoi clay harmon, pourquoi fallback CSS, pourquoi root layout, perf budget)
  - [ ] 8.2 Diagramme ASCII du flow détection → render

- [ ] **Task 9 — Validation manuelle** (AC: #4, #9)
  - [ ] 9.1 Test sur Chrome desktop (WebGL2 dispo) → effet visible
  - [ ] 9.2 Test sur Chrome avec `chrome://gpu` désactivé → fallback CSS visible
  - [ ] 9.3 Test sur iOS Safari (PWA installée) → fallback ou WebGL selon support
  - [ ] 9.4 Test clavier : Tab traverse les 5 onglets, Enter active
  - [ ] 9.5 Test contraste focus 7:1 (story 9.3 audit)

## Dev Notes

### Pourquoi clay harmon vs r3f

L'utilisateur a explicitement spécifié `https://github.com/clayharmon/webgl-liquid-glass`. Avantages :
- Code complet WebGL pur, ~5KB gzip
- Fallback CSS déjà inclus
- Pas de dépendance lourde (Three.js = 150KB+)
- Customizable via uniforms

### Architecture : pourquoi la navbar dans `app/layout.tsx`

```
app/
└── layout.tsx              ← <NavbarShell /> ICI (root, jamais re-rendu)
    ├── (frontend)/layout.tsx
    │   └── page.tsx        ← contenu page (re-rendu)
    └── (payload)/layout.tsx
```

Le pattern `app/layout.tsx` est rendu UNE fois par session. `(frontend)/layout.tsx` peut wrapper le contenu mais la navbar reste au-dessus.

### Pourquoi pas dans (frontend)/layout.tsx ?

Si la navbar était dans `(frontend)/layout.tsx`, elle serait remontée à chaque navigation entre route groups. Avec le root layout, elle persiste même quand on passe de `/` à `/admin` (mais on cache la navbar dans `/admin` via condition).

### Détection conditionnelle navbar admin

```tsx
// app/layout.tsx
import { headers } from 'next/headers'
const isAdminRoute = (await headers()).get('x-pathname')?.startsWith('/admin')
return (
  <html>
    <body>
      {children}
      {!isAdminRoute && <NavbarShell />}
    </body>
  </html>
)
```

(Nécessite middleware qui set `x-pathname` header — voir story 1.4 middleware.)

### Pièges à éviter

- ❌ Ne **PAS** mettre `<NavbarShell />` dans un Suspense boundary qui se reset à la navigation.
- ❌ Ne **PAS** importer le shader code en SSR (utiliser `dynamic({ ssr: false })` si nécessaire).
- ❌ Ne **PAS** laisser le `requestAnimationFrame` tourner en background tab (utiliser `document.hidden` listener).
- ❌ Ne **PAS** oublier le cleanup WebGL au démontage (memory leak garanti).
- ❌ Ne **PAS** hardcoder les couleurs glass — utiliser les CSS variables.

### Skills BMad pertinents

- **`impeccable/motion-design.md`** : pour les paramètres d'animation
- **`impeccable/cognitive-load.md`** : 5 onglets max (cf. la règle Miller 7±2 / on est large)
- **`impeccable/responsive-design.md`** : breakpoints navbar bottom→left

### Performance budget

| Métrique | Cible |
|----------|-------|
| Bundle initial JS navbar | < 30 KB gzip |
| Frame time WebGL | < 16ms (60fps) cible |
| Frame time fallback | n/a (CSS only, GPU-accelerated) |
| Init time | < 200 ms post-hydration |

Si on dépasse, on lazy-load le canvas (montre fallback en attendant) ou on simplifie le shader.

### Project Structure Notes

```
components/navbar/
  navbar-shell.tsx           # racine (client)
  liquid-glass-canvas.tsx    # WebGL renderer
  liquid-glass/
    shaders/                  # GLSL fragments
    program.ts                # création shader program
    state.ts                  # uniforms state
  css-glass-fallback.tsx     # fallback statique
  tab-icon.tsx               # icônes Solar
  tab-link.tsx               # un onglet (Link)
  notification-badge.tsx     # badge counter (story 5.3)
lib/navbar/
  detectWebgl.ts
docs/components/navbar.md
NOTICE.md                    # racine, attribution clay harmon
```

### References

- [Source: .claude/CLAUDE.md "Performance (CRITIQUE)"]
- [Source: .claude/architecture.md "ADR-04"]
- [Source: .claude/design.md "WebGL"]
- Repo : https://github.com/clayharmon/webgl-liquid-glass
- Apple Liquid Glass design : iOS 18 release notes
- Solar icon set : https://solar-icons.com/

### Library/Framework Requirements

- Aucune nouvelle dep si on copie le code clay harmon
- `@next/bundle-analyzer@^15.x` (dev only)

### Testing Requirements

- Test E2E navigation sans navbar re-render (story 1.18)
- Test perf Lighthouse navbar mobile (story 9.2)

## Dev Agent Record

### Agent Model Used
### Debug Log References
### Completion Notes List
### File List
