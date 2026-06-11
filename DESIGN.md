---
version: '1.0'
name: 'Design Inspiration Layout — Paroisse Nîmes Sud-Ouest'
description: "Système de design glass-first light : fond blanc, encre #0F172A, action orange, gradients pastels lilas/rose/bleu, Inter partout. Source de vérité unique de la refonte 2026-06. Adapté du design 'Design Inspiration Layout' (voir Annexe Adaptations en fin de fichier)."
colors:
  primary: '#0F172A'
  secondary: '#FD6703'
  tertiary: '#F5A345'
  neutral: '#FFFFFF'
  background: '#FFFFFF'
  surface: '#0F172A'
  text-primary: '#0F172A'
  text-secondary: '#64748B'
  border: '#E2E8F0'
  accent: '#0F172A'
typography:
  display-lg:
    fontFamily: 'Inter'
    fontSize: '48px'
    fontWeight: 500
    lineHeight: '48px'
    letterSpacing: '-0.025em'
  body-md:
    fontFamily: 'Inter'
    fontSize: '12px'
    fontWeight: 400
    lineHeight: '16px'
  label-md:
    fontFamily: 'Inter'
    fontSize: '12px'
    fontWeight: 500
    lineHeight: '16px'
rounded:
  full: '9999px'
spacing:
  base: '4px'
  sm: '4px'
  md: '6px'
  lg: '8px'
  xl: '10px'
  gap: '4px'
  card-padding: '16px'
  section-padding: '24px'
components:
  button-primary:
    backgroundColor: '{colors.secondary}'
    textColor: '{colors.neutral}'
    typography: '{typography.label-md}'
    rounded: '{rounded.full}'
    padding: '6px'
  card:
    backgroundColor: '{colors.neutral}'
    rounded: '16px'
    padding: '24px'
---

## Overview

- **Composition cues:**
  - Layout: Grid
  - Content Width: Bounded
  - Framing: Glassy
  - Grid: Strong

## Colors

The color system uses light mode with #0F172A as the main accent and #FFFFFF as the neutral foundation.

- **Primary (#0F172A):** Main accent and emphasis color.
- **Secondary (#FD6703):** Supporting accent for secondary emphasis.
- **Tertiary (#F5A345):** Reserved accent for supporting contrast moments.
- **Neutral (#FFFFFF):** Neutral foundation for backgrounds, surfaces, and supporting chrome.

- **Usage:** Background: #FFFFFF; Surface: #0F172A; Text Primary: #0F172A; Text Secondary: #64748B; Border: #E2E8F0; Accent: #0F172A

- **Gradients:** bg-gradient-to-br from-[#EAE2F8] to-[#F3E8FF], bg-gradient-to-tr from-[#E2D8F0] to-[#FADDF0], bg-gradient-to-br from-[#E0F2FE] to-[#FCE7F3] via-[#F3E8FF], bg-gradient-to-r from-blue-300 to-purple-300

## Typography

Typography relies on Inter across display, body, and utility text.

- **Display (`display-lg`):** Inter, 48px, weight 500, line-height 48px, letter-spacing -0.025em.
- **Body (`body-md`):** Inter, 12px, weight 400, line-height 16px.
- **Labels (`label-md`):** Inter, 12px, weight 500, line-height 16px.

## Layout

Layout follows a grid composition with reusable spacing tokens. Preserve the grid, bounded structural frame before changing ornament or component styling. Use 4px as the base rhythm and let larger gaps step up from that cadence instead of introducing unrelated spacing values.

Treat the page as a grid / bounded composition, and keep that framing stable when adding or remixing sections.

- **Layout type:** Grid
- **Content width:** Bounded
- **Base unit:** 4px
- **Scale:** 4px, 6px, 8px, 10px, 12px, 16px, 20px, 24px
- **Section padding:** 24px, 32px
- **Card padding:** 16px, 24px, 32px
- **Gaps:** 4px, 8px, 12px, 16px

## Elevation & Depth

Depth is communicated through glass, border contrast, and reusable shadow or blur treatments. Keep those recipes consistent across hero panels, cards, and controls so the page reads as one material system.

Surfaces should read as glass first, with borders, shadows, and blur only reinforcing that material choice.

- **Surface style:** Glass
- **Borders:** 1px #E2E8F0; 1px #F1F5F9; 1px #FFFFFF; 16px #0F172A
- **Shadows:** rgba(0, 0, 0, 0.04) 0px 8px 40px 0px; rgba(0, 0, 0, 0.1) 0px 20px 25px -5px, rgba(0, 0, 0, 0.1) 0px 8px 10px -6px; rgba(0, 0, 0, 0.1) 0px 4px 6px -1px, rgba(0, 0, 0, 0.1) 0px 2px 4px -2px
- **Blur:** 64px, 12px

### Techniques

- **Gradient border shell:** Use a thin gradient border shell around the main card. Drive the shell with linear-gradient(to right top, rgb(226, 216, 240), rgb(250, 221, 240)) so the edge reads like premium depth instead of a flat stroke. Keep the actual stroke understated so the gradient shell remains the hero edge treatment. Inset the real content surface inside the wrapper with a slightly smaller radius so the gradient only appears as a hairline frame.

## Shapes

Shapes rely on a tight radius system anchored by 8px and scaled across cards, buttons, and supporting surfaces. Icon geometry should stay compatible with that soft-to-controlled silhouette.

Use the radius family intentionally: larger surfaces can open up, but controls and badges should stay within the same rounded DNA instead of inventing sharper or pill-only exceptions.

- **Corner radii:** 8px, 16px, 40px, 9999px
- **Icon treatment:** Linear
- **Icon sets:** Solar

## Components

Anchor interactions to the detected button styles. Reuse the existing card surface recipe for content blocks.

### Buttons

- **Primary:** background #FD6703, text #FFFFFF, radius 9999px (voir Annexe A1 : assombri en #9C3800 pour AAA).

### Cards and Surfaces

- **Card surface:** background #FFFFFF, border 1px solid rgba(226, 232, 240, 0.6), radius 16px, padding 24px, shadow none.
- **Card surface:** background #FFFFFF, border 1px solid rgba(226, 232, 240, 0.6), radius 16px, padding 32px, shadow none.

### Iconography

- **Treatment:** Linear.
- **Sets:** Solar (fallback Lucide, voir Annexe A9).

## Do's and Don'ts

Use these constraints to keep future generations aligned with the current system instead of drifting into adjacent styles.

### Do

- Do use the primary palette as the main accent for emphasis and action states.
- Do keep spacing aligned to the detected 4px rhythm.
- Do reuse the Glass surface treatment consistently across cards and controls.
- Do keep corner radii within the detected 8px, 16px, 40px, 9999px family.

### Don't

- Don't introduce extra accent colors outside the core palette roles unless the page needs a new semantic state.
- Don't mix unrelated shadow or blur recipes that break the current depth system.
- Don't exceed the detected expressive motion intensity without a deliberate reason.

## Motion

Motion feels expressive but remains focused on interface, text, and layout transitions. Timing clusters around 300ms and 150ms. Easing favors ease and cubic-bezier(0.4, 0, 0.2, 1). Hover behavior focuses on color and shadow changes.

**Motion Level:** expressive

**Durations:** 300ms, 150ms, 500ms, 12000ms, 24000ms, 6000ms

**Easings:** ease, cubic-bezier(0.4, 0, 0.2, 1), ease-in-out

**Hover Patterns:** color, shadow

---

# ANNEXE — Décisions d'adaptation (Paroisse Nîmes Sud-Ouest, 2026-06-11)

Le design ci-dessus est la référence visuelle. Les écarts suivants sont **délibérés et normatifs** :
ils résolvent les conflits entre le design source et les contraintes du projet (WCAG AAA,
PWA mobile-first, identité des 5 paroisses). En cas de doute, le design source fait foi pour
l'esthétique, cette annexe fait foi pour les valeurs exactes.

## A1 — Contraste WCAG AAA (écarts mesurés au ratio près)

Le projet exige 7:1 (texte normal) / 4.5:1 (texte large). Plusieurs tokens du design échouent :

| Token design               | Ratio sur blanc | Décision                                                                                                                                                                                                                                                |
| -------------------------- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `#FD6703` (secondary)      | 2.95:1          | **Jamais en texte, jamais en fond de texte blanc.** Réservé : aplats décoratifs avec liseré, icônes sur encre (6.05:1 sur `#0F172A`), gradients, chiffres display ≥ 24px sur fonds pastels. Token `--c-brand`.                                          |
| Action / CTA               | —               | Nouveau rôle `--c-secondary: #9C3800` (orange brûlé, **7.05:1** avec texte blanc) : fond des boutons primaires, liens d'action, états actifs. Le bouton du design (#FD6703 + blanc = 2.95:1) est non conforme, assombri conformément à la règle projet. |
| `#F5A345` (tertiary)       | 2.06:1          | Fonds doux uniquement (badges, icon containers) avec texte encre (8.68:1). Jamais de texte tertiary sur blanc.                                                                                                                                          |
| `#64748B` (text-secondary) | 4.76:1          | Démote en `--c-text-faint` (texte large / placeholders / décoratif). Le texte secondaire courant devient `#475569` (**7.58:1**), le texte d'appui fort `#334155` (10.35:1).                                                                             |

## A2 — Couleurs des 5 paroisses (ré-étalonnées, AAA sur blanc)

Teintes conservées (identité territoriale), saturation/luminosité recalées pour fond blanc,
ratio ≥ 7:1 (utilisables en texte et badge) :

| Paroisse                             | Ancien    | Nouveau   | Ratio | Soft (fond pastel assorti) |
| ------------------------------------ | --------- | --------- | ----- | -------------------------- |
| Bethléem (doré ambre)                | `#c58a3d` | `#7A4D08` | 7.26  | `#FAF0DC`                  |
| Notre-Dame des Enfants (bleu marial) | `#4a6e94` | `#33567F` | 7.56  | `#E3EDF8`                  |
| Caissargues (prune)                  | `#8e4a6e` | `#7E3F63` | 7.56  | `#F7E8F1`                  |
| Saint-Pierre (rouge martyr)          | `#b14b4b` | `#93312F` | 7.72  | `#FBE9E7`                  |
| Saint-Césaire (vert olivier)         | `#5e8b6f` | `#3A5F44` | 7.24  | `#E6F1E8`                  |

Usage inchangé : pilule active du sélecteur, bordure de la parish card, dot du badge paroisse.
Jamais en fond de page ni en grande surface.

## A3 — Typographie

- **Inter partout** (next/font/google, variable). Remplace Fraunces (display), EB Garamond et Geist.
  La variable CSS `--font-display` est conservée mais pointe sur Inter : les classes `font-display`
  existantes rendent Inter automatiquement. `--font-mono` passe sur la pile système.
- **Body 16px minimum** (contrainte a11y projet) : le `body-md` 12px du design est réservé aux
  **labels, captions et métadonnées**, jamais au texte courant.
- Échelle : display 48/36/28 (Inter 500, -0.025em, `text-wrap: balance`), headline 24/20/18
  (Inter 600, -0.02em), body 16 (400 / 1.6), body-sm 14 (métadonnées denses), label 12 (500),
  caption 12 (400). `--text-base` reste pilotable par la préférence utilisateur (16 à 22px).
- Lecture longue (lectures AELF, homélies) : Inter 17px / 1.75, 65ch max.

## A4 — Tokens conservés par nom, changés par valeur

Pour minimiser le blast radius (même technique que la migration Lumineux 2026-05-30), les noms
`--c-*`, `--p-*`, `--r-*`, `--s-*`, `--sh-*` sont conservés, seules les valeurs changent :

- `--c-primary` → `#0F172A` (encre : emphasis, focus ring, pilules actives encre)
- `--c-secondary` → `#9C3800` (action : boutons, nav active — ex-teal foncé)
- `--c-tertiary` → `#F5A345` (fonds doux décoratifs)
- `--c-brand` (nouveau) → `#FD6703` (orange vif décoratif / sur encre)
- `--c-sage` (slot conservé sans renommage massif) → `#9C3800`, `--c-sage-soft` → `#FFF1E6`
  (numéros de versets, icônes saint-du-jour restent cohérents)
- `--c-bg` → `#FFFFFF` ; `--c-bg-warm` → `#F8FAFC` (sections alternées)
- Neutrals → ramp slate : `#F8FAFC`, `#F1F5F9`, `#E2E8F0`, `#CBD5E1`
- Ombres → recettes noires douces du design (0.04 / 0.06 / 0.10), plus de teinte teal
- `--c-violet-soft` et consorts → pastels alignés sur les gradients lilas/rose/bleu du design

## A5 — Radii

Famille design {8, 16, 40, 9999}. Tokens interpolés dans la même ADN : `--r-1: 4px`
(micro-badges), `--r-2: 8px`, `--r-3: 12px`, `--r-4: 16px` (cards), `--r-5: 24px`,
`--r-6: 40px` (héros), `--r-pill: 9999px`. 12 et 24 sont des demi-pas assumés pour les
contrôles denses et panneaux moyens (éviter les sauts brutaux 8→16→40).

## A6 — Gradient border shell

`.border-shell` re-skinné : `linear-gradient(to right top, rgb(226,216,240), rgb(250,221,240))`,
hairline 1px, rayon externe = rayon interne + 1px. **Une card héros par écran maximum** : ça doit
rester le traitement premium.

## A7 — Dark mode : EN PAUSE

Aucun token dark dans globals.css. `data-theme` est forcé à `light` dans le layout (le cookie et
la machinerie sont conservés pour réactivation future). `prefers-color-scheme: dark` n'est plus
honoré. Le toggle de /parametres/apparence est neutralisé (« bientôt disponible »).

## A8 — Accents liturgiques et sémantiques

Conservés (exigence produit : couleur du temps liturgique) mais recalés AAA et harmonisés slate :
violet `#5B4B9E`, rouge `#93312F`, or `#7A4D08`, bleu `#33567F`, vert ordinaire `#3A5F44`,
rose `#A04E63`. Urgent : `#B91C1C` en fond de badge bold blanc, `#991B1B` en texte sur blanc.
Succès `#1F6B3F`. Variants soft pastels assortis aux gradients du design. Toujours en dots,
badges et liserés — jamais en fills de page.

## A9 — Icônes

Set cible **Solar Linear**, livré en SVG locaux (`components/icons/solar/`) recopiés au besoin,
pas de dépendance iconify complète (budget bundle). Lucide reste le fallback sur les écrans non
migrés et quand l'équivalent Solar n'existe pas. Stroke 1.5, taille 20/24.

## A10 — Motion

Tokens conservés (150/300ms, `cubic-bezier(0.4,0,0.2,1)`) + `--motion-slow: 500ms` et boucles
ambiantes 6s/12s/24s réservées aux gradients décoratifs (`.animate-aurora`). Moteur unique :
Motion 12 (`lib/motion/`). `prefers-reduced-motion` et `data-reduced-motion` coupent tout,
boucles ambiantes comprises. Hover = couleur + ombre uniquement (pas de scale > 1.03).

## A11 — Règles éditoriales et qualité (héritées des audits impeccable, toujours en vigueur)

- **Pas d'em-dash (—) ni de `--` dans la microcopy.** Virgules, deux-points, parenthèses.
- **Un eyebrow maximum par écran.** Eyebrows numérotés (01/02/03) interdits hors flux séquencés.
- **Pas de gradient text** (`background-clip: text`). Couleur pleine toujours.
- **Pas de side-stripe borders** (> 1px colorés à gauche/droite des cards). Ban absolu.
- **Pas de cards blanches empilées sur blanc** sans liseré : utiliser `--c-neutral-100` ou le
  gradient border shell pour la séparation.
- **Chaque écran livre son empty state et son error state.** Empty : titre Inter 500, appui
  `text-secondary`, un seul CTA. Erreur : ton humain (« Cette page n'a pas pu charger »), jamais
  de code technique.
- **Jamais de spinner brut** : skeleton screens.
- **Pas de "streamline/empower/leverage/seamless"** ni d'anglicismes marketing dans la copy FR.
- **Pas de modal en premier réflexe** : inline et progressive disclosure d'abord.
- Compteurs à zéro masqués (pas de « 0 notification » en badge).
