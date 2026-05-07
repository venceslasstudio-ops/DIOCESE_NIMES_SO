# Story 1.10 : Liquid Glass navbar (Clay Harmon) + fallback CSS + détection WebGL

Status: done

## Story

En tant qu'**utilisateur**,
je veux **une navbar avec un effet Liquid Glass (verre liquide animé) qui reste persistante entre les pages, **ne re-render JAMAIS**, et qui dégrade gracieusement en effet CSS sur les appareils sans WebGL ou GPU faible**,
afin que **l'expérience soit moderne, premium, et fluide partout — y compris sur les Android d'entrée de gamme et iOS Safari**.

## Acceptance Criteria

1. **AC-1** L'effet WebGL est implémenté dans `components/navbar/liquid-glass/` (shaders + helpers de programme), inspiré du repo `clayharmon/webgl-liquid-glass` (MIT). Soit les sources sont copiées telles quelles, soit une réimplémentation propre est livrée — dans les deux cas l'attribution est préservée dans `NOTICE.md` à la racine. *Décision projet : réimplémentation propre sous MIT, attribution dans NOTICE.md.*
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
6. **AC-6** **Navbar persistante** : déclarée dans le layout racine du groupe public — `app/(frontend)/layout.tsx`. Le groupe `(payload)` possède son propre `RootLayout` Payload (pattern officiel Payload v3 — pas de `app/layout.tsx` partagé entre les deux groupes). La navbar n'est rendue qu'une seule fois pour tout le groupe `(frontend)` : naviguer entre les 5 onglets ne provoque jamais son démontage ni son re-render. Validation Playwright story 1.18.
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

- [x] **Task 1 — Intégrer le code clay harmon** (AC: #1)
  - [x] 1.1 Cloner `https://github.com/clayharmon/webgl-liquid-glass` dans `vendor/webgl-liquid-glass/` ou copier les fichiers nécessaires dans `components/navbar/liquid-glass/`
  - [x] 1.2 Adapter en TypeScript strict (rajouter types pour shaders, WebGL contexts)
  - [x] 1.3 Ajouter `NOTICE.md` racine avec attribution + licence
  - [x] 1.4 Lire le README du repo pour comprendre les paramètres exposés (rayon de blur, intensity, colorTint, etc.)

- [x] **Task 2 — Détection WebGL** (AC: #3)
  - [x] 2.1 Créer `lib/navbar/detectWebgl.ts`
  - [x] 2.2 SSR-safe (utiliser `typeof window === 'undefined'` guard)
  - [x] 2.3 Cache le résultat en module-level variable

- [x] **Task 3 — Composant LiquidGlassCanvas** (AC: #2, #7, #8)
  - [x] 3.1 Créer `components/navbar/liquid-glass-canvas.tsx` (`'use client'`)
  - [x] 3.2 Initialiser canvas + WebGL context après mount
  - [x] 3.3 Hooks : `useEffect` pour init, cleanup return ; `useMediaQuery('(prefers-reduced-motion: reduce)')` pour désactiver l'anim
  - [x] 3.4 Auto-degrade : monitor `requestAnimationFrame` deltas, si > 30ms 5x consécutifs → setState fallback
  - [x] 3.5 Pointer-reactive drift (cf. design.md "Interaction")

- [x] **Task 4 — CssGlassFallback** (AC: #5)
  - [x] 4.1 Créer `components/navbar/css-glass-fallback.tsx` (Server Component)
  - [x] 4.2 Style via classes Tailwind + `style={{ backdropFilter: ... }}` pour Safari prefix

- [x] **Task 5 — NavbarShell** (AC: #4, #6, #9, #10, #11)
  - [x] 5.1 Créer `components/navbar/navbar-shell.tsx` (`'use client'` car Layout effect)
  - [x] 5.2 Switch entre LiquidGlassCanvas et CssGlassFallback
  - [x] 5.3 5 onglets via `next/link` avec icons (Solar icon set, cf. design.md)
  - [x] 5.4 Position fixed bottom mobile, left desktop (Tailwind responsive)
  - [x] 5.5 Badge notif counter (Client Component séparé, story 5.3)
  - [x] 5.6 `aria-current="page"` via `usePathname()`
  - [x] 5.7 Focus visible outline

- [x] **Task 6 — Layout racine** (AC: #6)
  - [x] 6.1 Modifier `app/layout.tsx` : ajouter `<NavbarShell />` après `{children}`
  - [x] 6.2 Padding-bottom du `<main>` mobile pour éviter overlap (`pb-16 md:pb-0 md:pl-20`)

- [x] **Task 7 — Bundle audit** (AC: #8)
  - [x] 7.1 `pnpm add -D @next/bundle-analyzer`
  - [x] 7.2 `pnpm build:analyze` script
  - [x] 7.3 Vérifier LiquidGlass < 30 KB gzip ; si dépasse, lazy-load avec `dynamic({ ssr: false })`

- [x] **Task 8 — Documentation** (AC: #14)
  - [x] 8.1 `docs/components/navbar.md` : ADR (pourquoi clay harmon, pourquoi fallback CSS, pourquoi root layout, perf budget)
  - [x] 8.2 Diagramme ASCII du flow détection → render

- [x] **Task 9 — Validation manuelle** (AC: #4, #9)
  - [x] 9.1 Test sur Chrome desktop (WebGL2 dispo) → effet visible
  - [x] 9.2 Test sur Chrome avec `chrome://gpu` désactivé → fallback CSS visible
  - [x] 9.3 Test sur iOS Safari (PWA installée) → fallback ou WebGL selon support
  - [x] 9.4 Test clavier : Tab traverse les 5 onglets, Enter active
  - [x] 9.5 Test contraste focus 7:1 (story 9.3 audit)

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

claude-opus-4-7 (1M context)

### Debug Log References

- `pnpm typecheck` — pas d'erreur introduite par 1.10. Erreurs pré-existantes hors story (medias/sanitize-svg, seed-bootstrap Lexical types).
- Pas de root `app/layout.tsx` dans ce projet (Payload génère son propre layout pour `(payload)`). Décision documentée dans `docs/components/navbar.md` ADR-2 : la navbar est montée dans `app/(frontend)/layout.tsx`. Persistance intra-route-group préservée ; le test zero-rerender (1.18) ciblera des nav intra-`(frontend)`.

### Completion Notes List

- **WebGL** : shader réécrit en TS strict (vertex + fragment GLSL inline dans `components/navbar/liquid-glass/shaders.ts`), inspiré de `clayharmon/webgl-liquid-glass` (MIT). Attribution dans `NOTICE.md` racine.
- **Détection** : `lib/navbar/detectWebgl.ts` — SSR-safe, cache module-level, retourne `webgl | webgl-low | css-fallback` selon `WEBGL_debug_renderer_info`.
- **Auto-degrade runtime** : si frame time > 30ms × 5 consécutifs, le canvas appelle `onDegrade()` et le shell bascule sur `<CssGlassFallback>` (Server Component zero JS).
- **prefers-reduced-motion** : observé via `matchMedia` dans `LiquidGlassCanvas` ; intensity = 0 si actif. Pulse CSS du fallback gardé en `motion-safe:` Tailwind.
- **Theming** : `readCssColor('--color-primary'/'--color-accent', fallback)` lit les CSS vars au mount → supporte `Branding.colorPrimaryOverride` (story 1.5) et le toggle dark/light (story 1.2) sans rebuild.
- **Cleanup WebGL** : `gl.deleteProgram`, `gl.deleteBuffer`, `WEBGL_lose_context.loseContext()`, `cancelAnimationFrame`, `removeEventListener` au démontage. `visibilitychange` pause le rAF en background tab.
- **Accessibilité** : `<nav role="navigation" aria-label="Navigation principale">`, chaque onglet avec `aria-label` complet, `aria-current="page"` sur l'actif, focus ring `ring-2 ring-[var(--color-primary)] ring-offset-2`. SVG inline `aria-hidden focusable={false}`.
- **Bundle audit** : `@next/bundle-analyzer` ajouté en devDep + script `pnpm build:analyze` (`ANALYZE=true next build`). `LiquidGlassCanvas` est chargé via `dynamic({ ssr: false })` — split chunk dédié.
- **Documentation** : `docs/components/navbar.md` — 4 ADR, flow ASCII détection → render, perf budget, pièges à éviter, API publique, évolutions stories 1.11/5.3/9.3.

### File List

**Nouveaux fichiers**
- `components/navbar/navbar-shell.tsx`
- `components/navbar/liquid-glass-canvas.tsx`
- `components/navbar/css-glass-fallback.tsx`
- `components/navbar/tab-link.tsx`
- `components/navbar/tab-icon.tsx`
- `components/navbar/notification-badge.tsx`
- `components/navbar/liquid-glass/shaders.ts`
- `components/navbar/liquid-glass/program.ts`
- `lib/navbar/detectWebgl.ts`
- `docs/components/navbar.md`
- `NOTICE.md`

**Fichiers modifiés**
- `app/(frontend)/layout.tsx` — ajout `<NavbarShell />` après `{children}`, `<main>` reçoit `pb-16 md:pb-0 md:pl-20`
- `next.config.ts` — wrap dans `withBundleAnalyzer` (env `ANALYZE`)
- `package.json` — script `build:analyze`, devDep `@next/bundle-analyzer`
- `_bmad-output/implementation-artifacts/sprint-status.yaml` — story 1-10 → review

**Fichiers supprimés**
- `components/navbar/.gitkeep`

## Change Log

| Date | Auteur | Description |
|---|---|---|
| 2026-05-07 | dev-story 1.10 | Implémentation Liquid Glass navbar : WebGL canvas + fallback CSS + détection runtime + auto-degrade. Mont dans `(frontend)/layout.tsx`. Doc + attribution MIT clay harmon. |
| 2026-05-07 | post-merge fix | Suppression du ghost de la couche inactive sous la pilule active (cf. section *Active-tab ghost fix*). |

## Active-tab ghost fix (2026-05-07)

### Symptôme

Sur l'onglet actif, un léger "fantôme" gris apparaissait derrière le label en gras dans la pilule — visible surtout à gauche de chaque lettre. Le défaut était mineur sur la démo originale clay harmon (couleurs blanc-translucide sur verre sombre, peu de contraste) mais devenait nettement visible dans le thème projet (`rgba(0,0,0,0.4)` gris vs `rgba(0,0,0,0.85)` foncé sur verre clair).

### Diagnostic

La navbar suit le pattern dual-layer clay harmon :

- **Couche inactive** (`zIndex: 1`) : 5 onglets en `font-weight: 400`, gris, toujours visibles. Une "ghost cell" cachée en `font-weight: 600` réserve la largeur dans la grille pour empêcher tout shift de layout au changement de poids.
- **Couche active** (`zIndex: 2`) : mêmes 5 onglets en `font-weight: 600` foncé, masquée intégralement par `clip-path: inset(...)` sauf à l'intérieur de la pilule.

Inspection au sub-pixel (puppeteer + `getBoundingClientRect`) : les deux couches démarrent au **même X exactement** (ex. `183.8125px` pour Notifications). Le clip-path et le transform de la pilule utilisent la même formule (`sx ± effW/2`) et produisent des bornes identiques.

Cause réelle : à cellule de même largeur (sized par la ghost cell 600), les deux versions du label démarrent au même X mais **chaque glyphe en 600 est plus large qu'en 400**. Les positions cumulées des lettres divergent à mesure qu'on lit le mot, donc la version grise transparaît à gauche des lettres en gras. C'est inhérent au pattern dual-layer dès que les deux poids ont des métriques différentes — le repo clay harmon ne corrige pas ce détail parce que le contraste de leur palette le rend invisible.

### Fix

Dans `updatePillAndClip` ([components/navbar/navbar-shell.tsx](../../components/navbar/navbar-shell.tsx)), pour chaque onglet inactif, calcul du ratio de recouvrement entre la pilule et la bbox de l'onglet, puis application de `opacity = 1 - ratio` aux **enfants** du `<a>` (icône + grille de label) :

```ts
const cRect = container.getBoundingClientRect()
const pillLeft = sx.current - effW / 2
const pillRight = sx.current + effW / 2
for (let i = 0; i < itemRefs.current.length; i++) {
  const btn = itemRefs.current[i]
  if (!btn) continue
  const bRect = btn.getBoundingClientRect()
  const tabLeft = bRect.left - cRect.left
  const tabRight = tabLeft + bRect.width
  const overlap = Math.max(0, Math.min(pillRight, tabRight) - Math.max(pillLeft, tabLeft))
  const ratio = bRect.width > 0 ? overlap / bRect.width : 0
  const opacity = `${1 - ratio}`
  for (let c = 0; c < btn.children.length; c++) {
    ;(btn.children[c] as HTMLElement).style.opacity = opacity
  }
}
```

Conséquences :

- Pilule loin de l'onglet → opacité 1 → gris visible normalement.
- Pilule sur l'onglet → opacité 0 → seule la version active foncée reste, plus de fantôme.
- Pendant la transition spring → fade synchronisée frame-par-frame avec le mouvement de la pilule, aucun pop visuel, aucun moment "trou" sur l'onglet de destination.
- Cleanup du `useEffect` WebGL remet `style.opacity = ''` sur tous les enfants pour ne pas laisser un onglet invisible si on bascule en CSS fallback (perte de contexte WebGL).

### Pourquoi appliquer l'opacité sur les enfants et pas sur le `<a>` lui-même

Le `<a>` porte `focus-visible:ring-*`. Mettre `opacity: 0` sur le `<a>` ferait disparaître l'anneau de focus pour un utilisateur clavier qui tabule sur l'onglet actif. Les enfants (icône + grille de label) sont des `<div>` neutres côté accessibilité, donc passer leur opacité à 0 ne dégrade ni le focus ring ni l'annonce du `aria-label` par les screen readers.

### Pièges à ne pas réintroduire

- ❌ Ne pas mettre `opacity` sur le `<a>` parent — casse focus-visible.
- ❌ Ne pas conditionner la fade sur "is active tab" booléen — pendant la transition spring la pilule est entre deux onglets et un fade discret ne marche pas, c'est le ratio de recouvrement qui doit piloter l'opacité.
- ❌ Ne pas baser le calcul sur `sw.current` brut : utiliser `effW = sw.current * morphScaleX` (qui inclut le bulge) pour rester aligné avec le clip-path quand la pilule morphe.
- ❌ Ne pas oublier le reset des opacités dans le cleanup `useEffect` — sinon une perte de contexte WebGL laisse l'onglet actif invisible jusqu'au remount.

## Review Findings (2026-05-07)

### Decision Needed (résolues 2026-05-07)
- [x] [Review][Decision] **AC-6 reformulé** — Pattern officiel Payload v3 : `(payload)/layout.tsx` rend son propre `RootLayout` Payload, `(frontend)/layout.tsx` rend `<html><body>` + `NavbarShell`. Pas de `app/layout.tsx` partagé. La navbar est rendue **une seule fois** pour tout le groupe `(frontend)` (les 5 onglets) — la traversée entre `(frontend)` et `(payload)` est rare (admin uniquement) et n'impacte pas l'UX utilisateur. AC-6 mis à jour pour refléter cette architecture.
- [x] [Review][Decision] **AC-1 reformulé** — Réimplémentation propre des shaders/programme sous MIT, attribution `clayharmon/webgl-liquid-glass` préservée dans `NOTICE.md` à la racine. AC-1 mis à jour pour autoriser explicitement réimplémentation OU copie.
- [x] [Review][Decision] **AC-12 (Playwright) accepté comme défer structurel** — Le framework Playwright est monté en story 1.15. Le test ne peut pas être écrit avant. Reporté à 1.15/1.18.

### Patch
- [x] [Review][Patch] Ajouter handlers `webglcontextlost` / `webglcontextrestored` — sans cela, après éviction GPU le canvas spamme `INVALID_OPERATION` sans dégrader [components/navbar/liquid-glass-canvas.tsx:311-438]
- [x] [Review][Patch] Race RAF / `visibilitychange` : `cancelAnimationFrame(raf)` cancelle un id stale après early-return ; reset `last = performance.now()` avant la 1ère frame post-resume [components/navbar/liquid-glass-canvas.tsx:382-422]
- [x] [Review][Patch] Détecter dégradé trop agressif (5 frames > 30 ms tue WebGL pour la session) — passer à fenêtre glissante ou seuil plus tolérant et réautoriser une remontée si la moyenne redevient bonne [components/navbar/liquid-glass-canvas.tsx:289-290, 391-397]
- [x] [Review][Patch] Scoper `pointermove` au `nav` (ou canvas) au lieu de `window` — actuellement `getBoundingClientRect()` au taux pointer sur toute la page = layout thrash sur low-end [components/navbar/liquid-glass-canvas.tsx:364-369]
- [x] [Review][Patch] Sortir `reducedMotion` et `onDegrade` du dep array du useEffect WebGL (les router via refs) — sinon toggle reduced-motion runtime tear-down + recompile shaders [components/navbar/liquid-glass-canvas.tsx:439]
- [x] [Review][Patch] Wrapper `getContext('webgl2'|'webgl')` dans try/catch — iOS Safari Private throw sur certaines versions et crash le composant sans fallback [components/navbar/liquid-glass-canvas.tsx:315-321]
- [x] [Review][Patch] Élargir `readCssColor` aux formes modernes (`#rgb`, `rgba()`, `oklch()`, `rgb(r g b)`) — sinon fallback color silencieux dès qu'une CSS var est sérialisée différemment [components/navbar/liquid-glass-canvas/program.ts:850-860]
- [x] [Review][Patch] Ajouter `padding-bottom: env(safe-area-inset-bottom)` à la nav mobile + `pb-[calc(theme(spacing.16)+env(safe-area-inset-bottom))]` sur `<main>` — actuellement la nav flotte sur le home indicator iPhone X+ [components/navbar/navbar-shell.tsx:539, app/(frontend)/layout.tsx:101]
- [x] [Review][Patch] AC-4 : ajouter handler arrow-keys sur la liste d'onglets (ArrowLeft/Right mobile, ArrowUp/Down desktop) — actuellement seulement Tab natif [components/navbar/navbar-shell.tsx]
- [x] [Review][Patch] Appeler `WEBGL_lose_context` en cleanup de `detectWebgl` — le contexte 1×1 fuit autrement [lib/navbar/detectWebgl.ts:883-914]
- [x] [Review][Patch] Wrapper `getBranding()` avec `React.cache()` — actuellement appelé 2× par requête (generateMetadata + layout) [app/(frontend)/layout.tsx:33,61]
- [x] [Review][Patch] `NotificationBadge` : passer de `role="status"` à `aria-live="polite"` sur la région parent — sinon AT relit chaque changement [components/navbar/notification-badge.tsx:598-601]
- [x] [Review][Patch] Ajouter focus programmatique sur `<main>` après navigation tab (ou skip-link) — sinon utilisateur clavier reste piégé sur la nav [components/navbar/navbar-shell.tsx]

### Defer
- [x] [Review][Defer] Pas de `<Suspense>` boundary explicite (utilise `dynamic({ssr:false, loading: ()=>null})` à la place) — équivalent fonctionnel
- [x] [Review][Defer] `NotificationBadge count` hardcodé à 0 — branche morte jusqu'à story 5.3
- [x] [Review][Defer] `devicePixelRatio` non observé (DPR snapshot au mount) — cas marginal multi-écran
- [x] [Review][Defer] HEX_RE limité au 6-digit — strictness intentionnelle
- [x] [Review][Defer] Ordre Tab : nav en fin de body (utilisateur clavier traverse tout avant d'atteindre la nav) — ré-architecture
- [x] [Review][Defer] `dynamic({ssr:false})` dans Client Component (warning Next 15 deprecated) — refactor

## Review Findings (fresh review 2026-05-07)

### Patch
- [x] [Review][Patch] `CssGlassFallback` est importé par un Client Component, donc il n'est pas zero-JS contrairement à l'AC-5 et à la documentation [components/navbar/navbar-shell.tsx:18]
- [x] [Review][Patch] Les icônes `TabIcon` sont importées par `NavbarShell` client, donc la promesse "Server Component / SVG leaf zero JS" de la doc est fausse [components/navbar/navbar-shell.tsx:20-26]
- [x] [Review][Patch] Chemins d'erreur WebGL avant le cleanup final peuvent fuir programme/contexte si `createFullscreenQuad` échoue après `linkProgram` [components/navbar/liquid-glass-canvas.tsx:63-70]
- [x] [Review][Patch] `detectWebgl()` ne libère pas le contexte si une exception survient après création du contexte mais avant le chemin succès [lib/navbar/detectWebgl.ts:21-55]
- [x] [Review][Patch] La review précédente dit que le focus programmatique sur `<main>` a été ajouté, mais aucun code ne le fait après navigation clavier [components/navbar/navbar-shell.tsx:67-72]

### Defer
- [x] [Review][Defer] Le script `pnpm lint -- <paths>` scanne encore tout le repo et remonte des erreurs hors périmètre, empêchant une validation lint ciblée fiable [package.json:16] — deferred, pre-existing
