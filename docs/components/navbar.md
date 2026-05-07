# Navbar Liquid Glass — ADR & guide d'utilisation

> Story 1.10. Composant **central** de l'app : persistant, animé, accessible.

## Décisions architecturales (ADR)

### ADR-1 — Choix de la stack `clayharmon/webgl-liquid-glass` plutôt que `react-three-fiber`

| Critère | clay harmon (MIT) | r3f / three.js |
|---|---|---|
| Bundle gzip | ~5 KB shaders + glue | 150+ KB |
| Dépendances | 0 | three + r3f + reconciler |
| Customisation | uniforms directs | scene-graph, plus de couches |
| SSR-safe | trivial (skip ssr) | demande dynamic loader + suspense |

→ **Choisi : clay harmon**, réécrit en TS strict pour éliminer le runtime cost et coller à notre design system. Cf. `NOTICE.md` racine pour l'attribution MIT.

### ADR-2 — Navbar montée dans `app/(frontend)/layout.tsx`, pas dans un `app/layout.tsx` racine

Le projet n'a actuellement pas de root layout dédié : chaque route group (`(frontend)`, `(payload)`) a son propre `layout.tsx` qui déclare `<html>`/`<body>`. C'est imposé par Payload CMS qui génère son propre layout pour `/admin`.

Conséquence pratique : la navbar est placée dans `(frontend)/layout.tsx`. Elle est donc :

- **persistante** entre toutes les routes du groupe `(frontend)` (`/`, `/prier`, `/communaute`, etc.) — Next.js ne la re-render pas pendant la nav intra-groupe ;
- **absente** de `/admin` (route group `(payload)`), ce qui est le comportement voulu.

Le test E2E zero-rerender (story 1.18) doit donc cibler la navigation intra-`(frontend)`, pas la traversée de groupes.

### ADR-3 — Fallback CSS runtime + détection au mount

Trois niveaux :

1. **`webgl`** : full WebGL, intensité 1.0, animations à 60fps cible.
2. **`webgl-low`** : même WebGL, intensité 0.45 (drift et halo réduits) — pour `swiftshader`/`llvmpipe`/`software`.
3. **`css-fallback`** : `backdrop-filter: blur(20px) saturate(180%)` + gradient subtil — feuille React légère rendue par le shell client, sans logique runtime dédiée.

Si la frame time dépasse 30ms 5× consécutivement (heuristique Adreno 308), `LiquidGlassCanvas` appelle `onDegrade()` et le `NavbarShell` bascule sur le fallback CSS sans rebuild.

### ADR-4 — `prefers-reduced-motion`

Si l'utilisateur a activé cette préférence : `intensity = 0` (canvas reste, mais aucune animation). Le `motion-safe:` Tailwind couvre aussi le pulse CSS du fallback.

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
    ├─ oui ─► <LiquidGlassCanvas lowPower={lowPower} onDegrade={()=>setCapability('css-fallback')} />
    │              │
    │              └─ si frame time > 30ms × 5 ──► onDegrade() ──► bascule CSS
    │
    └─ non ─► <CssGlassFallback />   (markup CSS léger, sans effet runtime)
```

## Performance budget

| Métrique | Cible | Mesure |
|---|---|---|
| Bundle initial JS navbar (split chunk) | < 30 KB gzip | `pnpm build:analyze` (story 1.10 task 7) |
| Frame time WebGL (Adreno 308) | < 16 ms (60 fps) | Playwright perf (story 1.11 task 7) |
| Init time post-hydration | < 200 ms | RUM Plausible (story 1.14) |
| Re-render entre routes intra-groupe | **0** | Playwright zero-rerender (story 1.18) |

## Pièges à éviter

- ❌ Ne **pas** re-monter `<NavbarShell />` plus haut dans l'arbre que `(frontend)/layout.tsx` — le déclenchement causerait un re-render à chaque traversée de boundary Suspense.
- ❌ Ne **pas** importer `liquid-glass-canvas.tsx` en SSR. Il est chargé via `dynamic({ ssr: false })`.
- ❌ Ne **pas** laisser `requestAnimationFrame` tourner background tab — le `visibilitychange` listener pause/relance proprement.
- ❌ Ne **pas** hardcoder les couleurs glass dans le shader — `readCssColor('--color-primary', …)` lit la CSS variable au mount, ce qui supporte automatiquement le `Branding.colorPrimaryOverride` (story 1.5) et le mode light/dark (story 1.2).
- ❌ Ne **pas** oublier le cleanup WebGL : `gl.deleteProgram`, `gl.deleteBuffer`, `WEBGL_lose_context.loseContext()` au démontage (mémoire GPU).

## API publique

```tsx
import { NavbarShell } from '@/components/navbar/navbar-shell'

// Déjà mounté dans app/(frontend)/layout.tsx — n'instanciez pas ailleurs.
```

| Composant interne | Type | Rôle |
|---|---|---|
| `NavbarShell` | Client | Décide capability, monte canvas ou fallback, rend les onglets |
| `LiquidGlassCanvas` | Client (lazy, ssr:false) | Rendu WebGL |
| `CssGlassFallback` | Client leaf | Backdrop-filter + gradient |
| `TabLink` | Client | `<Link>` avec aria-current, focus ring |
| `TabIcon` (`HomeIcon`, …) | Client leaf | SVG inline |
| `NotificationBadge` | Client | Stub — sera câblé en story 5.3 |

## Évolutions à venir

- **Story 1.11** : prefetch on mount, `useOptimistic` active tab, View Transitions API.
- **Story 5.3** : câbler `NotificationBadge` au store de notifications.
- **Story 9.3** : audit AAA contraste focus-ring + tests VoiceOver/TalkBack.
