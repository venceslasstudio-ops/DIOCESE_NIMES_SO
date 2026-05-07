# Story 1.2 : Design tokens, fonts & shadcn/ui

Status: ready-for-dev

## Story

En tant que **développeur principal**,
je veux **Tailwind 4 configuré avec les CSS variables de `design.md` (palette Aura - Curation Flow), les polices Playfair Display + Geist chargées via `next/font`, shadcn/ui initialisé avec un thème dérivé, et un système de tokens d'espacement/typographie/élévation cohérent**,
afin que **chaque composant futur consomme la même DA et que la conformité visuelle au design soit automatique, non un effort de discipline**.

## Acceptance Criteria

1. **AC-1** Tailwind 4 (`tailwindcss@4.x`) est installé via `@tailwindcss/postcss`. La config est dans `app/globals.css` avec `@import "tailwindcss"` + `@theme` (le mode "CSS-first" de Tailwind 4) — pas de `tailwind.config.ts` lourd.
2. **AC-2** Les couleurs de `design.md` sont déclarées comme CSS custom properties dans `app/globals.css` :
   - `--color-primary: #7A9E7E`
   - `--color-secondary: #4A634D`
   - `--color-tertiary: #79A9A0`
   - `--color-neutral: #E1E5DF`
   - `--color-background: #181C19`
   - `--color-surface: #E1E5DF`
   - `--color-text-primary: #E1E5DF`
   - `--color-text-secondary: #2C3B31`
   - `--color-border: #7A9E7E`
   - `--color-accent: #7A9E7E`
   Et exposées en classes Tailwind via le bloc `@theme` (`--color-primary` → `bg-primary`, `text-primary`, `border-primary`, etc.).
3. **AC-3** Un mode dark/light **inversé** est défini : `:root` = base sombre (Aura), `[data-theme="light"]` = inversion claire respectant les contrastes WCAG AAA. Le toggle se fait via une data-attribute sur `<html>`. **L'auto-détection système** est gérée via `prefers-color-scheme` et fallback `data-theme` utilisateur (Story 6.4 finalisera le toggle UI).
4. **AC-4** Les polices sont chargées via `next/font/google` :
   - `Playfair_Display` (weights: 400, 500, 600) → variable `--font-playfair`
   - `Geist` (weights: 300, 400, 500) → variable `--font-geist`
   - Préchargement (preload), `display: swap`, fallback metric matching activé.
   Les variables sont attachées à `<html>` dans le root layout.
5. **AC-5** Les tokens de typographie de `design.md` sont déclarés en `@theme` Tailwind :
   - `--text-headline-lg: 36px / 45px / -0.025em` (Playfair 400)
   - `--text-body-md: 14px / 22.75px` (Geist 300)
   - Plus extensions sémantiques : `headline-md` (28px/36px), `headline-sm` (22px/28px), `body-lg` (16px/24px), `body-sm` (12px/18px), `caption` (11px/16px). **NB : la taille minimale du texte affiché à l'utilisateur est 16px** (NFR-02 accessibilité), donc `body-md=14px` est réservé aux UI controls/labels secondaires.
6. **AC-6** Les tokens d'espacement (4px base, échelle 1/2/4/8/16/24/32/40 px) sont déclarés. Tailwind 4 utilise par défaut une échelle 0.25rem-based — on s'aligne avec `--spacing: 0.25rem`.
7. **AC-7** Les tokens d'élévation/border-radius sont définis :
   - `--radius-base: 2px` (corner radius de design.md, "tight family")
   - `--radius-md: 4px`, `--radius-lg: 8px` (uniquement pour les surfaces larges)
   - Shadow `--shadow-elevated: rgba(0,0,0,0.05) 0px 1px 2px 0px`
   - Gradient border shell prêt à l'emploi : classe utilitaire `.border-shell` dans `globals.css` reproduisant `linear-gradient(to right bottom, rgba(255,255,255,0.1), rgba(0,0,0,0))` (cf. design.md "Techniques").
8. **AC-8** shadcn/ui est initialisé via `pnpm dlx shadcn@latest init` :
   - Style: `new-york`
   - Base color: `neutral` (sera surchargée par nos tokens)
   - CSS variables: Yes
   - Le `components/ui/` est créé avec un alias `@/components/ui`
   - Les CSS variables shadcn (background, foreground, card, primary, etc.) sont **mappées** sur nos tokens Aura — pas de double système.
9. **AC-9** 5 composants shadcn de base sont installés et stylés conformément à la DA : `button`, `input`, `label`, `card`, `dialog`. Ils respectent le `radius-base: 2px` et utilisent les tokens `primary`/`secondary`/`accent`.
10. **AC-10** Un fichier `lib/utils/cn.ts` (utilitaire `cn` shadcn) est créé. Type strict.
11. **AC-11** Une page de démonstration `app/(frontend)/_design-system/page.tsx` (cachée derrière un check `process.env.NODE_ENV === 'development'`) affiche tous les tokens (couleurs swatches, échelle typo, espacement, ombres, composants shadcn) — utile pour valider visuellement et pour les futures stories UI.
12. **AC-12** Tailwind classe `prefers-reduced-motion` est respectée : un utilitaire `motion-safe:` est utilisé dans tous les exemples ; documenté dans `_design-system/page.tsx`.
13. **AC-13** Le contraste minimum 7:1 est vérifié pour le texte normal sur fond surface, 4.5:1 pour le texte large (NFR-02). Inclure une note dans `_design-system/page.tsx` qui valide les paires.
14. **AC-14** Le linter ne signale aucun mismatch entre les tokens utilisés et la palette définie.

## Tasks / Subtasks

- [ ] **Task 1 — Installation Tailwind 4** (AC: #1)
  - [ ] 1.1 Désinstaller la config Tailwind créée par `create-next-app` (Tailwind 3) : `pnpm remove tailwindcss postcss autoprefixer`
  - [ ] 1.2 Installer Tailwind 4 : `pnpm add -D tailwindcss@^4 @tailwindcss/postcss@^4`
  - [ ] 1.3 Créer/remplacer `postcss.config.mjs` pour utiliser `@tailwindcss/postcss`
  - [ ] 1.4 Remplacer le contenu de `app/globals.css` avec `@import "tailwindcss"` et le bloc `@theme` complet

- [ ] **Task 2 — Déclaration des tokens couleurs + dark mode** (AC: #2, #3)
  - [ ] 2.1 Déclarer toutes les CSS variables couleurs sous `:root` (mode sombre par défaut, conforme Aura)
  - [ ] 2.2 Déclarer le set inversé sous `[data-theme="light"]` avec calculs de contraste validés
  - [ ] 2.3 Mapper en `@theme inline` Tailwind pour générer les classes utilitaires
  - [ ] 2.4 Ajouter le snippet `prefers-color-scheme` dans le `<head>` du root layout (script inline, blocking, pour éviter FOUC)

- [ ] **Task 3 — Polices via next/font** (AC: #4)
  - [ ] 3.1 Importer `Playfair_Display` et `Geist` dans `app/layout.tsx`
  - [ ] 3.2 Configurer `subsets: ['latin']`, `display: 'swap'`, `variable` pour chaque font
  - [ ] 3.3 Appliquer les `font-variable` au `<html className={...}>`
  - [ ] 3.4 Mapper `--font-sans` → Geist et `--font-display` → Playfair dans `@theme`

- [ ] **Task 4 — Typographie & espacement & élévation** (AC: #5, #6, #7)
  - [ ] 4.1 Déclarer les tokens typographiques (`--text-*`) dans `@theme`
  - [ ] 4.2 Déclarer l'échelle d'espacement (alignée 4px base)
  - [ ] 4.3 Déclarer les radius et shadow tokens
  - [ ] 4.4 Implémenter la classe utilitaire `.border-shell` (gradient border shell)

- [ ] **Task 5 — shadcn/ui init + theming** (AC: #8, #9, #10)
  - [ ] 5.1 `pnpm dlx shadcn@latest init` (interactif, choisir new-york + neutral + CSS vars)
  - [ ] 5.2 Mapper les CSS vars shadcn (`--background`, `--foreground`, `--primary`, etc.) sur nos tokens Aura — éditer `app/globals.css`
  - [ ] 5.3 Installer composants : `pnpm dlx shadcn@latest add button input label card dialog`
  - [ ] 5.4 Vérifier que `lib/utils/cn.ts` existe (sinon créer)
  - [ ] 5.5 Modifier les variants des composants pour respecter `radius-base: 2px` (override variant default → `rounded-[2px]`)

- [ ] **Task 6 — Page de démo design system** (AC: #11, #12, #13)
  - [ ] 6.1 Créer `app/(frontend)/_design-system/page.tsx` (note : préfixe `_` exclut du routing public)
  - [ ] 6.2 Implémenter sections : Palette (swatches avec hex + nom + usage), Typographie (toutes les tailles dans un specimen), Espacement (visualisation 4/8/16/24/32 px), Élévation (3 cartes avec shadow), Composants (button variants, input, dialog open)
  - [ ] 6.3 Inclure une note d'audit a11y avec calculs de contraste (utiliser un commentaire JSX qui inclut les ratios calculés)
  - [ ] 6.4 Garder l'accès uniquement en `NODE_ENV === 'development'` via un guard

- [ ] **Task 7 — Validation** (AC: #14)
  - [ ] 7.1 `pnpm typecheck` passe sans erreur
  - [ ] 7.2 `pnpm lint` passe sans warning Tailwind (aucune classe non reconnue)
  - [ ] 7.3 `pnpm build` réussit
  - [ ] 7.4 Visual check de `_design-system/page.tsx` en dev — capture d'écran dans Notes

## Dev Notes

### Pourquoi Tailwind 4 et pas 3

Tailwind 4 est sorti stable en 2025. Avantages décisifs ici :
- **Config CSS-first** (`@theme`) : alignement parfait avec design.md qui exprime tout en CSS variables.
- **Performance** : compilation 5-10x plus rapide, gain net pendant le vibe coding.
- **Native CSS variables** pour tous les tokens : on peut surcharger en runtime (mode dark/light) sans recompile.

### Stratégie d'inversion dark/light

Le design Aura est **conçu en mode sombre** (background `#181C19`). Pour le mode clair, on n'inverse pas brutalement — on construit un set parallèle qui :
- Garde les accents primary/secondary/tertiary identiques (ils sont déjà désaturés)
- Inverse background ↔ surface ↔ text
- Maintient WCAG AAA (contraste 7:1 minimum)

Concrètement en mode light :
- `--color-background: #FAFAF8` (off-white doux)
- `--color-surface: #2C3B31` (carte sombre dans l'inverse, pour conserver l'identité)
- `--color-text-primary: #181C19`
- Reste à valider visuellement en story 6.4

### Pièges à éviter

- ❌ Ne **PAS** modifier le `tailwind.config.ts` — Tailwind 4 préfère le CSS-first via `@theme`. Si un fichier de config est créé par erreur par shadcn init, le supprimer et migrer vers `@theme`.
- ❌ Ne **PAS** importer les polices via `<link>` HTML — utiliser `next/font` pour bénéficier du size adjusting et du metric matching.
- ❌ Ne **PAS** utiliser de couleurs hardcodées dans les composants (`#7A9E7E` direct) — toujours via classe Tailwind ou CSS variable.
- ❌ Ne **PAS** activer un Tailwind plugin custom qui ferait double-emploi avec un token déjà défini.
- ❌ Ne **PAS** mettre la page `_design-system` dans une URL accessible publiquement — préfixe `_` ou guard NODE_ENV.

### Validation visuelle

La page `_design-system` est l'oracle visuel. À chaque story UI future, on s'y réfère pour valider qu'on n'a pas dérivé de la DA.

### Mapping shadcn → Aura tokens

| Variable shadcn | Token Aura |
|-----------------|------------|
| `--background` | `--color-background` |
| `--foreground` | `--color-text-primary` |
| `--card` | `--color-surface` |
| `--card-foreground` | `--color-text-secondary` |
| `--primary` | `--color-primary` |
| `--primary-foreground` | `--color-background` |
| `--secondary` | `--color-secondary` |
| `--secondary-foreground` | `--color-neutral` |
| `--muted` | `--color-neutral` |
| `--accent` | `--color-accent` |
| `--border` | `--color-border` |
| `--input` | `--color-border` |
| `--ring` | `--color-primary` |
| `--radius` | `--radius-base` (2px) |

### Skills BMad pertinents

- **`impeccable/typography.md`** + **`impeccable/typeset.md`** : à consulter avant de finaliser les classes typographiques. Documents de référence locaux : `.claude/skills/impeccable/reference/typography.md` et `.claude/skills/impeccable/reference/typeset.md`.
- **`impeccable/color-and-contrast.md`** : à consulter pour valider les paires de contraste WCAG AAA.

### Project Structure Notes

- `app/globals.css` est le **seul** fichier CSS global. Pas de feuilles de style additionnelles côté frontend.
- Les composants shadcn vivent dans `components/ui/` (alias `@/components/ui`). Ne pas les modifier en place pour des cas métier — créer un wrapper dans `components/<feature>/`.
- `lib/utils/cn.ts` est l'utilitaire shadcn standard (clsx + tailwind-merge).

### References

- [Source: .claude/design.md "Colors", "Typography", "Layout", "Elevation & Depth", "Shapes"]
- [Source: .claude/CLAUDE.md "Tailwind CSS"]
- [Source: .claude/PRD.md NFR-02 (Accessibilité)]
- [Source: .claude/skills/impeccable/reference/typography.md]
- [Source: .claude/skills/impeccable/reference/color-and-contrast.md]
- Tailwind 4 docs : https://tailwindcss.com/docs/v4-beta
- shadcn/ui : https://ui.shadcn.com/

### Library/Framework Requirements

- `tailwindcss@^4` + `@tailwindcss/postcss@^4`
- `next/font/google` (built-in Next.js 15)
- `class-variance-authority`, `clsx`, `tailwind-merge` (installés par shadcn init)
- shadcn/ui CLI (latest, exécuté via `pnpm dlx`)

### Testing Requirements

- Pas de tests unitaires/E2E pour cette story (infra de tests en story 1.15).
- **Validation manuelle** : ouvrir `localhost:3000/_design-system` en mode dev, vérifier visuellement les tokens, contrastes, typographies, composants shadcn.
- Audit a11y manuel avec axe DevTools (extension navigateur) sur la page de démo : 0 violation contraste.

## Dev Agent Record

### Agent Model Used
### Debug Log References
### Completion Notes List
### File List
