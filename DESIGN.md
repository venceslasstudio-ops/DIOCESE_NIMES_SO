---
version: '3.0'
name: 'Ollio — Paroisse Nîmes Sud-Ouest (direction A)'
description: "Système de design Ollio adapté : fond crème #FFF8DF, encre marine #162032, action marine profonde #08294A, surfaces blanches glass, radius 12, display géant avec accent serif italique, gradient aurora signature. Source de vérité unique de la refonte 2026-06 v2 (remplace Design Inspiration Layout). Généré depuis neuform.ai 'Ollio - Automate your life', adapté en Annexe."
colors:
  primary: '#FFF8DF'
  secondary: '#08294A'
  tertiary: '#162032'
  neutral: '#FFFFFF'
  background: '#FFF8DF'
  surface: '#FFFFFF'
  text-primary: '#162032'
  text-secondary: '#1E293B'
  border: '#FFFFFF'
  accent: '#FFF8DF'
typography:
  display-lg:
    fontFamily: 'System Font'
    fontSize: '101.6px'
    fontWeight: 500
    lineHeight: '93.472px'
    letterSpacing: '-0.065em'
  body-md:
    fontFamily: 'System Font'
    fontSize: '18px'
    fontWeight: 400
    lineHeight: '28px'
  label-md:
    fontFamily: 'System Font'
    fontSize: '14px'
    fontWeight: 500
    lineHeight: '20px'
rounded:
  md: '12px'
spacing:
  base: '12px'
  sm: '12px'
  md: '16px'
  lg: '24px'
  xl: '36px'
  gap: '2px'
  section-padding: '24px'
components:
  button-primary:
    backgroundColor: '{colors.neutral}'
    textColor: '{colors.tertiary}'
    typography: '{typography.label-md}'
    rounded: '{rounded.md}'
    padding: '12px'
  button-link:
    textColor: '{colors.tertiary}'
    typography: '{typography.label-md}'
    rounded: '0px'
    padding: '0px'
---

## Overview

- **Composition cues:**
  - Layout: Flex
  - Content Width: Full Bleed
  - Framing: Glassy
  - Grid: Minimal

## Colors

The color system uses light mode with #FFF8DF as the main accent and #FFFFFF as the neutral foundation.

- **Primary (#FFF8DF):** Main accent and emphasis color.
- **Secondary (#08294A):** Supporting accent for secondary emphasis.
- **Tertiary (#162032):** Reserved accent for supporting contrast moments.
- **Neutral (#FFFFFF):** Neutral foundation for backgrounds, surfaces, and supporting chrome.

- **Usage:** Background: #FFF8DF; Surface: #FFFFFF; Text Primary: #162032; Text Secondary: #1E293B; Border: #FFFFFF; Accent: #FFF8DF

## Typography

Typography relies on System Font across display, body, and utility text.

- **Display (`display-lg`):** System Font, 101.6px, weight 500, line-height 93.472px, letter-spacing -0.065em.
- **Body (`body-md`):** System Font, 18px, weight 400, line-height 28px.
- **Labels (`label-md`):** System Font, 14px, weight 500, line-height 20px.

## Layout

Layout follows a flex composition with reusable spacing tokens. Preserve the flex, full bleed structural frame before changing ornament or component styling. Use 12px as the base rhythm and let larger gaps step up from that cadence instead of introducing unrelated spacing values.

Treat the page as a flex / full bleed composition, and keep that framing stable when adding or remixing sections.

- **Layout type:** Flex
- **Content width:** Full Bleed
- **Base unit:** 12px
- **Scale:** 12px, 16px, 24px, 36px, 40px, 48px, 64px, 80px
- **Section padding:** 24px, 88px
- **Gaps:** 2px, 6px, 8px, 16px

## Elevation & Depth

Depth is communicated through glass, border contrast, and reusable shadow or blur treatments. Keep those recipes consistent across hero panels, cards, and controls so the page reads as one material system.

Surfaces should read as glass first, with borders, shadows, and blur only reinforcing that material choice.

- **Surface style:** Glass
- **Borders:** 3px #FFFFFF; 1px #FFFFFF
- **Shadows:** rgba(0, 0, 0, 0.05) 0px 1px 2px 0px; rgba(15, 23, 42, 0.1) 0px 10px 15px -3px, rgba(15, 23, 42, 0.1) 0px 4px 6px -4px
- **Blur:** 18px, 12px

### Techniques

- **Aurora (gradient border shell):** la signature visuelle. Pile de radial-gradients multicolores
  (bleu → bleu profond → ciel → jaune → orange → rouge → rose, fondu blanc en bas) :
  `radial-gradient(circle at -4% 4%, rgba(0,148,255,0.98) 0%, rgba(0,154,255,0.82) 15%, transparent 34%), radial-gradient(circle at 11% 12%, rgba(0,45,150,0.95) 0%, rgba(0,83,200,0.65) 10%, transparent 25%), radial-gradient(circle at 32% 12%, rgba(159,230,255,0.98) 0%, rgba(196,241,255,0.82) 20%, transparent 39%), radial-gradient(circle at 55% 10%, rgb(255,239,40) 0%, rgba(255,226,35,0.95) 27%, transparent 48%), radial-gradient(circle at 78% 12%, rgba(255,175,0,0.98) 0%, rgba(255,118,24,0.82) 24%, transparent 45%), radial-gradient(circle at 104% 8%, rgba(255,24,90,0.95) 0%, rgba(255,72,122,0.78) 26%, transparent 49%), radial-gradient(circle at 90% 47%, rgba(255,137,178,0.7) 0%, rgba(255,200,210,0.75) 29%, transparent 54%), radial-gradient(circle at 47% 46%, rgba(255,243,118,0.88) 0%, rgba(255,251,203,0.78) 23%, transparent 49%), radial-gradient(circle at 32% 75%, rgb(255,251,225) 0%, rgba(255,248,223,0.82) 34%, transparent 58%), linear-gradient(rgba(255,252,231,0) 0%, rgba(255,250,237,0.72) 63%, rgb(255,255,255) 100%)`.
  Réservé aux heroes et grands moments. Le texte posé dessus est toujours encre #162032
  sur les zones claires (jamais sur les pôles saturés sans voile).

## Shapes

Shapes rely on a tight radius system anchored by 12px and scaled across cards, buttons, and supporting surfaces. Icon geometry should stay compatible with that soft-to-controlled silhouette.

Use the radius family intentionally: larger surfaces can open up, but controls and badges should stay within the same rounded DNA instead of inventing sharper or pill-only exceptions.

- **Corner radii:** 12px, 9999px
- **Icon treatment:** Bold
- **Icon sets:** Lucide (voir Annexe B7)

## Components

Anchor interactions to the detected button styles.

### Buttons

- **Primary (sur fond clair) :** background #08294A, texte #FFFFFF, radius 12px (Annexe B1).
- **Primary (sur fond sombre/aurora) :** background #FFFFFF, texte #162032, radius 12px.
- **Links:** texte #162032, souligné au hover, radius 0, padding 0.

### Iconography

- **Treatment:** Bold (stroke 2).
- **Sets:** Lucide.

## Do's and Don'ts

### Do

- Do use the primary palette as the main accent for emphasis and action states.
- Do keep spacing aligned to the detected 12px rhythm.
- Do reuse the Glass surface treatment consistently across cards and controls.
- Do keep corner radii within the detected 12px, 9999px family.

### Don't

- Don't introduce extra accent colors outside the core palette roles unless the page needs a new semantic state.
- Don't mix unrelated shadow or blur recipes that break the current depth system.
- Don't exceed the detected moderate motion intensity without a deliberate reason.

## Motion

Motion feels controlled and interface-led across text, layout, and section transitions. Timing clusters around 150ms and 500ms. Easing favors ease and cubic-bezier(0.4, 0, 0.2, 1). Hover behavior focuses on text and color changes.

**Motion Level:** moderate

**Durations:** 150ms, 500ms

**Easings:** ease, cubic-bezier(0.4, 0, 0.2, 1)

**Hover Patterns:** text, color, grayscale

---

# ANNEXE B — Décisions d'adaptation (2026-06-11, révision v3 « direction A »)

Écarts délibérés et normatifs entre le design source Ollio et la webapp paroissiale.
L'esthétique source fait foi ; cette annexe fait foi pour les valeurs exactes.

## B0 — Révision v3 « direction A » (PRIME sur le reste de l'annexe en cas de conflit)

Validée par l'utilisateur sur mocks (docs/audits/direction-2026-06-11/, option A) :

- **Surfaces** : fond `#FFFFFF` pur, neutres zinc (`#FAFAFA`/`#F4F4F5`/`#E4E4E7`/`#D4D4D8`),
  bordure `#E4E4E7`, hairline `#F0F0F1`. Le crème `#FFF8DF` v2 est retiré partout
  (jugé vieillot par l'utilisateur).
- **Encre** : texte `#18181B`, secondary `#3F3F46`, muted `#52525B` (7.6:1 sur blanc ✓ AAA),
  faint `#71717A` (large uniquement).
- **Action** : encre profonde `#0B1220` (boutons, états actifs, focus, pilule active du dock).
  Le marine `#08294A` v2 n'est plus l'action. L'action est découplée de l'accent
  liturgique saisonnier (qui ne teinte plus jamais un bouton).
- **Aurora** : devient une CARTE compacte arrondie 20px (hero accueil) — plein écran
  uniquement sur /connexion. Fondu final vers blanc.
- **Typo** : display 34/28/22, body 15.5/24 — densité niveau app, fini le poster.
  L'accent serif italique (Instrument Serif) est conservé pour 1-2 mots des displays.
- **Chrome** : top bar glass blanche translucide (blur 18, hairline bas) avec logo intégré
  36px (plus de logo à cheval), nav desktop encre, chip paroisse pilule neutre ;
  **dock flottant pilule** mobile (détaché 14px du bas, blur 20, ombre portée,
  pilule active encre icône+label) à la place de la tab bar collée. La destination
  notifications s'appelle « Alertes » (dock ET page).
- **Composants** : HeroUI v3 comme base (`@heroui/react` — thème par variables croisées :
  `--accent` = action encre, `--field-border-width: 1px`, `--field-radius: 12px`,
  `.button` radius 12), copies ciblées React Bits/Aceternity/21st.dev pour les pièces
  signature.
- **Pastels** : réservés aux tuiles d'icônes (`#FFF7E0`/`#EEF4FF`/`#FFEEF0`), jamais en
  fond de row ni de page.

Le reste de l'annexe décrit la v2 ; ses règles non contredites (paroisses B2, icônes B7,
dark mode B8, règles éditoriales B9) restent en vigueur.

## B1 — Contraste WCAG AAA (mesuré sur crème #FFF8DF)

| Rôle                                  | Valeur    | Ratio | Note                                                                                                                             |
| ------------------------------------- | --------- | ----- | -------------------------------------------------------------------------------------------------------------------------------- |
| Texte principal `#162032`             | sur crème | 15.34 | ✓                                                                                                                                |
| Texte secondaire `#1E293B`            | sur crème | 13.75 | ✓                                                                                                                                |
| Texte muted `#475569`                 | sur crème | 7.12  | ✓ AAA limite, captions ok                                                                                                        |
| Texte faint `#64748B`                 | sur crème | 4.47  | texte large/placeholder uniquement                                                                                               |
| Action marine `#08294A` + texte blanc |           | 14.72 | ✓ — le bouton primaire sur fond clair est marine/blanc (le bouton blanc/encre du design est réservé aux fonds sombres et aurora) |
| Urgent texte `#991B1B`                | sur crème | 7.81  | fill badge `#B91C1C` + blanc gras autorisé                                                                                       |
| Succès `#1A5C36`                      | sur crème | 7.51  | ✓                                                                                                                                |

## B2 — Couleurs des 5 paroisses (recalées pour crème)

Bethléem `#6F4607` (7.73), NDE `#33567F` (7.11), Caissargues `#7E3F63` (7.11),
Saint-Pierre `#93312F` (7.26), Saint-Césaire `#355740` (7.63). Softs pastels conservés
(posés sur cards blanches uniquement). Usage : dot/badge/bordure, jamais en fond de page.

## B3 — Typographie

- **Pile système** (`-apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, 'Segoe UI',
Roboto, sans-serif`) : 0 Ko de fonte téléchargée, rendu natif iOS/Android (objectif
  « niveau app native »). Remplace Inter.
- **Accent serif italique** : `Instrument Serif` italic (next/font, ~15 Ko) via `--font-accent` /
  `.accent-serif`, pour 1 à 3 mots clés dans les displays (signature de l'image de référence
  « with AI-powered »). Jamais en body.
- Display : 101.6px du design borné à **clamp(40px, 8vw, 88px)** sur le hero d'accueil,
  56/40/28 ailleurs. Letter-spacing **-0.04em maximum** (le -0.065em source colle les lettres,
  plancher impeccable). Body 17-18px / 28px. Labels 14px/500. `--text-base` utilisateur conservé.
- Lecture longue (AELF, homélies) : 18px / 1.75, 65ch.

## B4 — Tokens conservés par nom, valeurs v2

- `--c-bg` → `#FFF8DF` (crème) ; `--c-bg-warm` → `#FFFCEF` ; `--c-surface` → blanc
- `--c-primary` → `#08294A` (marine, emphasis + action) ; `--c-primary-dim` → `#162032`
- `--c-secondary` → `#08294A` (l'action est marine — l'orange brûlé v1 disparaît)
- `--c-text` → `#162032`, secondary `#1E293B`, muted `#475569`, faint `#64748B`
- `--c-border` → `rgba(22, 32, 50, 0.08)` hairline sur blanc ; bordures **blanches 1px/3px**
  sur fonds teintés (recette du design)
- `--c-sage`/`--c-accent` (slots hérités) → marine `#08294A` ; softs → crème `#FFF4D6`
- Ombres : `--sh-1: 0 1px 2px rgba(0,0,0,0.05)` ; `--sh-3`/`--sh-hero` :
  `0 10px 15px -3px rgba(15,23,42,0.10), 0 4px 6px -4px rgba(15,23,42,0.10)`
- Radii : famille {12, 9999} — `--r-1: 6` (micro), `--r-2`–`--r-4: 12`, `--r-5: 16`,
  `--r-6: 24` (héros, interpolation assumée), `--r-pill: 9999`
- Blur glass : 12px (cards) / 18px (chrome)

## B5 — Structure (refonte, pas re-skin)

- **Top bar marine** (`#08294A`, full-bleed, sticky) sur toutes les routes : logo du diocèse
  **à cheval** sur le bord bas de la barre (moitié dans la barre, moitié sur la page, comme
  nimes-catholique.fr), **dropdown paroisse** (remplace la rangée de pilules), recherche,
  et sur desktop la navigation principale (Accueil, Prier, Communauté, Dons) + CTA blanc.
- **Tab bar mobile** : barre d'onglets iOS glass (blur 18, fond blanc 0.85, hairline),
  5 onglets, pilule active animée Motion (layoutId), badge non-lus. Remplace le dock à
  magnification (lag perçu). Montée une fois dans le layout racine, jamais re-render.
- **Heroes** : aurora full-bleed (Accueil, Connexion) ou bandes crème pleine largeur ;
  cards blanches radius 12 dessus. Plus de border-shell lilas ni de heroes encre v1.
- Contenu borné à 1120px (le full-bleed concerne les fonds, pas la mesure du texte).

## B6 — Aurora : règles d'usage

1 aurora max par écran (Accueil hero, Connexion, célébrations). Texte encre uniquement
sur les zones claires (bas du gradient, fondu blanc) ; les pôles saturés ne portent jamais
de texte < 24px. Boucle ambiante lente autorisée (drift 24s, débrayée par reduced-motion).
Implémentation CSS pure (pas de WebGL).

## B7 — Icônes

**Lucide** partout, stroke 2 (« Bold » du design), tailles 20/24. Le set Solar de la v1 est
abandonné (cohérence avec l'existant, pas de dépendance de plus). Les SVG inline existants
passent à stroke 2.

## B8 — Dark mode : toujours EN PAUSE

Identique v1 (A7) : light forcé, machinerie conservée.

## B9 — Hérités v1 toujours en vigueur

Règles éditoriales (em-dash interdit, 1 eyebrow max/écran, pas de gradient text, pas de
side-stripe, empty+error states obligatoires, skeletons jamais de spinner, compteurs zéro
masqués, microcopy FR spécifique), motion débrayée par `prefers-reduced-motion` +
`data-reduced-motion`, et exigences a11y AAA du projet.

## B10 — Espace contributeur /c : frontière maison ↔ HeroUI v3 (refonte 2026-06-13)

HeroUI v3 (`@heroui/react`) est thémé sous `.c-app` via le bloc « HeroUI v3 → tokens
contributeur » en tête de `app/(contributeur)/c/tokens.css` (mapping `--accent`,
`--field-*`, `--surface-*`, `--danger/success/warning-*` sur l'encre `#0B1220`). Pas de
provider global hormis `Toast.Provider` (monté une fois dans `components/contributeur/toaster.tsx`).
`@heroui/styles` est importé dans `tokens.css` (le layout `/c` n'importe pas `globals.css`).

**HeroUI pour** : feedback et overlays (`Toast` via `toast.success/danger/promise`,
`AlertDialog`, `Modal`, `Drawer`), champs (`TextField`, `TextArea`, `NumberField`, `Switch`,
`Select`, `SearchField`), navigation/segmentation (`Tabs`, `Menu`), listes génériques
(`EmptyState`, `Skeleton`, `Spinner`, `Tag`/`TagGroup`, `Avatar`, `Tooltip`, `ProgressBar`).

**Maison (NON migrés — identité visuelle métier)** : `StatusChip`, `ParishChip`, `KpiTile`,
`CNavbar` (dock + FAB « + » animé spring), `CTopBar`, `StickyBar`, `RoleBadge`, `CLogo`,
le `DatePicker` contributeur (`components/contributeur/date-picker.tsx`) et les chips de
sélection (catégorie/paroisse) — couleurs paroisses/statuts sans équivalent HeroUI.

**Collisions de noms** : importer en alias préfixe `H` (`import { Avatar as HAvatar }`) quand
un nom maison existe déjà.

**Feedback après action** : toujours un `toast` (jamais de bannière absolue bricolée) —
sauf l'erreur d'auth du composer qui garde une bannière inline (lien « Se connecter »).
Toute décision irréversible (modération, écrasement de programmation) passe par un
`AlertDialog` de confirmation ; toute action destructive en 1 tap propose un undo (toast
action) ou une confirmation.
