# Navbar Liquid Glass — ADR & guide d'utilisation

> Story 1.10. Composant **central** de l'app : persistant, animé, accessible.

## Décisions architecturales (ADR)

### ADR-1 — Choix de la stack `clayharmon/webgl-liquid-glass` plutôt que `react-three-fiber`

| Critère       | clay harmon (MIT)    | r3f / three.js                    |
| ------------- | -------------------- | --------------------------------- |
| Bundle gzip   | ~5 KB shaders + glue | 150+ KB                           |
| Dépendances   | 0                    | three + r3f + reconciler          |
| Customisation | uniforms directs     | scene-graph, plus de couches      |
| SSR-safe      | trivial (skip ssr)   | demande dynamic loader + suspense |

→ **Choisi : clay harmon**, réécrit en TS strict pour éliminer le runtime cost et coller à notre design system. Cf. `NOTICE.md` racine pour l'attribution MIT.

### ADR-2 — Navbar montée dans `app/(frontend)/layout.tsx`, pas dans un `app/layout.tsx` racine

Le projet n'a actuellement pas de root layout dédié : chaque route group (`(frontend)`, `(payload)`) a son propre `layout.tsx` qui déclare `<html>`/`<body>`. C'est imposé par Payload CMS qui génère son propre layout pour `/admin`.

Conséquence pratique : la navbar est placée dans `(frontend)/layout.tsx`. Elle est donc :

- **persistante** entre toutes les routes du groupe `(frontend)` (`/`, `/prier`, `/communaute`, etc.) — Next.js ne la re-render pas pendant la nav intra-groupe ;
- **absente** de `/admin` (route group `(payload)`), ce qui est le comportement voulu.

Le test E2E zero-rerender (story 1.18) doit donc cibler la navigation intra-`(frontend)`, pas la traversée de groupes.

### ADR-3 — Fallback CSS runtime + détection au mount

Trois niveaux :

1. **`webgl`** : full WebGL avec shader exact Clay Harmon (SDF specular, chromatic aberration, motion shimmer, pill tracking).
2. **`webgl-low`** : même WebGL, spring physics et effets réduits — pour `swiftshader`/`llvmpipe`/`software`.
3. **`css-fallback`** : la nav utilise son propre `backdrop-filter: blur(40px) saturate(170%)` + `background: rgba(255,255,255,0.45)` — le canvas WebGL est simplement omis, la pill CSS reste animée par spring physics.

Si WebGL échoue au mount ou `webglcontextlost` se produit, `NavbarShell` bascule sur le fallback CSS sans rebuild.

### ADR-4 — `prefers-reduced-motion`

Si l'utilisateur a activé cette préférence : springs settle instantanément, le rAF rend une seule frame statique, et le motion shimmer est désactivé. Le canvas reste monté mais n'anime plus.

## Flow détection → render

```
NavbarShell mount
    │
    ▼
detectWebgl()  ── SSR ──►  'css-fallback'
    │
    ├─ webgl2 / webgl context dispo ?
    │       │
    │       ├─ non ─► 'css-fallback'
    │       └─ oui ─► WEBGL_debug_renderer_info
    │                   │
    │                   ├─ swiftshader/software/llvmpipe ─► 'webgl-low'
    │                   └─ sinon                            ─► 'webgl'
    │
    ▼
useWebgl ?
    ├─ oui ─► <canvas> overlay + spring pill + motion tracker
    │              │
    │              └─ webglcontextlost / init error ──► setCapability('css-fallback')
    │
    └─ non ─► nav CSS fallback (backdrop-filter + background inline) sans canvas
```

## Performance budget

| Métrique                               | Cible            | Mesure                                   |
| -------------------------------------- | ---------------- | ---------------------------------------- |
| Bundle initial JS navbar (split chunk) | < 30 KB gzip     | `pnpm build:analyze` (story 1.10 task 7) |
| Frame time WebGL (Adreno 308)          | < 16 ms (60 fps) | Playwright perf (story 1.11 task 7)      |
| Init time post-hydration               | < 200 ms         | RUM Plausible (story 1.14)               |
| Re-render entre routes intra-groupe    | **0**            | Playwright zero-rerender (story 1.18)    |

## Pièges à éviter

- ❌ Ne **pas** re-monter `<NavbarShell />` plus haut dans l'arbre que `(frontend)/layout.tsx` — le déclenchement causerait un re-render à chaque traversée de boundary Suspense.
- ❌ Ne **pas** laisser `requestAnimationFrame` tourner en background tab — le `visibilitychange` listener pause/relance proprement.
- ❌ Ne **pas** hardcoder les couleurs glass dans le shader — `parseColor(activeColor)` lit la couleur CSS au mount.
- ❌ Ne **pas** oublier le cleanup WebGL : `gl.deleteProgram`, `WEBGL_lose_context.loseContext()`, remove listeners au démontage (mémoire GPU).
- ❌ Ne **pas** oublier `pointer-events: none` sur le canvas — sinon le drag/pill est bloqué.

## API publique

```tsx
import { NavbarShell } from '@/components/navbar/navbar-shell'

// Déjà mounté dans app/(frontend)/layout.tsx — n'instanciez pas ailleurs.
```

| Composant interne         | Type                     | Rôle                                                                          |
| ------------------------- | ------------------------ | ----------------------------------------------------------------------------- |
| `NavbarShell`             | Client                   | Nav flottante, spring physics, WebGL overlay, pill CSS, drag & light tracking |
| `LiquidGlassRenderer`     | Client (inline in shell) | Rendu WebGL SDF specular + chromatic aberration                               |
| `CssGlassFallback`        | Client leaf              | Non utilisé actuellement — le fallback est le style inline de la nav          |
| `TabIcon` (`HomeIcon`, …) | Client leaf              | SVG inline (Solar set)                                                        |
| `NotificationBadge`       | Client                   | Stub — sera câblé en story 5.3                                                |
| `spring.ts`               | Utilitaire               | Spring physics (stiffness 340, damping 26)                                    |
| `motion.ts`               | Utilitaire               | Pointer + device orientation light tracker                                    |

## Évolutions à venir

- **Story 5.3** : câbler `NotificationBadge` au store de notifications.
- **Story 9.3** : audit AAA contraste focus-ring + tests VoiceOver/TalkBack.
