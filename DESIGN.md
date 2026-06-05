---
name: Aura — Paroisse Nîmes Sud-Ouest
description: Sage-warm community PWA design system for 5 catholic parishes in southwest Nîmes
colors:
  # Brand sage (the spine)
  primary: oklch(0.42 0.085 210)
  primary-dim: '#6a8e6e'
  secondary: oklch(0.30 0.07 215)
  tertiary: oklch(0.55 0.09 205)
  # Neutrals (always tinted toward primary)
  neutral: '#e1e5df'
  neutral-50: '#f4f6f2'
  neutral-100: '#ecefe9'
  neutral-200: '#d7dcd4'
  neutral-300: '#bac2b6'
  # Surfaces
  bg: oklch(0.985 0.005 80)
  bg-warm: oklch(0.97 0.012 80)
  surface: '#ffffff'
  # Ink ramp
  text-primary: '#1b221c'
  text-secondary: '#2c3b31'
  text-muted: '#5c6b5f'
  text-faint: '#8d9a8f'
  # Borders
  border: '#cad6cb'
  border-strong: '#a4b8a7'
  divider: '#dfe5e0'
  # 5 parish identifiers (one per church, ankering territorial identity)
  paroisse-bethleem: '#c58a3d' # doré ambre
  paroisse-nde: '#4a6e94' # bleu marial
  paroisse-caissargues: '#8e4a6e' # prune
  paroisse-stpierre: '#b14b4b' # rouge martyr
  paroisse-stcesaire: '#5e8b6f' # vert olivier
  # Liturgical accents (used by season, sparingly)
  violet: '#6c5da8'
  rouge: '#b14b4b'
  rose: '#e8a6b3'
  or: '#c99a4d'
  bleu: '#4a6e94'
  # Brand-relation accents
  accent: '#c99a4d' # ochre — the warm spark
  diocese-orange: '#e84e0f'
  diocese-green: '#6cb23e'
  # Semantic
  destructive: '#b83b3b'
  success: '#5e8b6f'
typography:
  display:
    fontFamily: 'Fraunces, Georgia, serif'
    fontSize: 'clamp(28px, 6vw, 48px)'
    fontWeight: 500
    lineHeight: 1.05
    letterSpacing: '-0.02em'
  headline:
    fontFamily: 'Fraunces, Georgia, serif'
    fontSize: 'clamp(22px, 4.5vw, 36px)'
    fontWeight: 500
    lineHeight: 1.15
    letterSpacing: '-0.02em'
  title:
    fontFamily: 'Fraunces, Georgia, serif'
    fontSize: 'clamp(18px, 3.5vw, 28px)'
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: '-0.015em'
  subtitle:
    fontFamily: 'Fraunces, Georgia, serif'
    fontSize: '18px'
    fontWeight: 500
    lineHeight: 1.3
  body:
    fontFamily: 'Geist, Inter, system-ui, sans-serif'
    fontSize: '16px'
    fontWeight: 400
    lineHeight: 1.6
  body-sm:
    fontFamily: 'Geist, Inter, system-ui, sans-serif'
    fontSize: '14px'
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: 'Geist, Inter, system-ui, sans-serif'
    fontSize: '10.5px'
    fontWeight: 600
    lineHeight: 1.4
    letterSpacing: '0.12em'
  caption:
    fontFamily: 'Geist, Inter, system-ui, sans-serif'
    fontSize: '11.5px'
    fontWeight: 400
    lineHeight: 1.4
rounded:
  none: '0px'
  xs: '2px'
  sm: '6px'
  md: '10px'
  lg: '14px'
  xl: '20px'
  '2xl': '28px'
  pill: '9999px'
spacing:
  '0_5': '2px'
  '1': '4px'
  '2': '8px'
  '3': '12px'
  '4': '16px'
  '5': '20px'
  '6': '24px'
  '8': '32px'
  '10': '40px'
  '12': '48px'
  '16': '64px'
components:
  button-primary:
    backgroundColor: '{colors.secondary}'
    textColor: '{colors.neutral-50}'
    rounded: '{rounded.md}'
    padding: '12px 24px'
    typography: '{typography.body-sm}'
  button-primary-hover:
    backgroundColor: '{colors.text-primary}'
  button-secondary:
    backgroundColor: '{colors.surface}'
    textColor: '{colors.secondary}'
    rounded: '{rounded.md}'
    padding: '12px 24px'
  button-ghost:
    backgroundColor: 'transparent'
    textColor: '{colors.text-secondary}'
    rounded: '{rounded.md}'
    padding: '10px 16px'
  pill-active:
    backgroundColor: '{colors.secondary}'
    textColor: '{colors.neutral-50}'
    rounded: '{rounded.pill}'
    padding: '8px 16px'
    typography: '{typography.body-sm}'
  pill-inactive:
    backgroundColor: 'transparent'
    textColor: '{colors.text-muted}'
    rounded: '{rounded.pill}'
    padding: '8px 16px'
  card-default:
    backgroundColor: '{colors.surface}'
    textColor: '{colors.text-primary}'
    rounded: '{rounded.lg}'
    padding: '16px'
  card-hero:
    backgroundColor: '{colors.secondary}'
    textColor: '{colors.neutral-50}'
    rounded: '{rounded.2xl}'
    padding: '24px'
  card-gospel:
    backgroundColor: '{colors.neutral-100}'
    textColor: '{colors.text-primary}'
    rounded: '{rounded.xl}'
    padding: '20px'
  input-default:
    backgroundColor: '{colors.surface}'
    textColor: '{colors.text-primary}'
    rounded: '{rounded.md}'
    padding: '12px 14px'
  badge-liturgical:
    backgroundColor: '{colors.or}'
    textColor: '{colors.text-primary}'
    rounded: '{rounded.pill}'
    padding: '3px 10px'
    typography: '{typography.label}'
---

## 1. Overview · The Aura System

**Creative North Star:** _The lit chapel at 8am_ — light pouring through the south transept window onto stone, the warmth of a place that's been welcoming people for a long time without being precious about it. The system is sage-and-cream by spine, with a single ochre spark and five parish hues that carry territorial identity.

**Aesthetic philosophy.** The interface is the front step of a church kept open all day: bright, calm, swept clean, with one warm light on. Hospitality is the design's first job — a 75-year-old paroissien and a 22-year-old visitor must both feel addressed without either being condescended to or shouted at.

This system is the **Lumineux** direction crystallised: it borrows the openness and color confidence of Prie en chemin (deep colored hero blocks on warm-cream surfaces, generous breathing room, serif headlines with sans body), but anchors itself in the sage-dominant palette already adopted by the project so we keep continuity with what's shipped.

**Anti-references** (codified — see PRODUCT.md for the full list):

- Sites paroissiaux WordPress 2010 (navy header + carousel of events). Refused.
- Apps SaaS "Linear for parishes" (black+violet, mono fonts, decorative glassmorphism). Refused.
- Sites diocesains institutionnels (rigid beige/bordeaux grids, dense info without hierarchy). Refused.

**Mood adjectives:** lumineux, fraternel, accueillant, ancré, posé, joyeux-sans-clinquant.

## 2. Colors · Deep Teal, Warm Cream and One Sage Thread

The system commits to **Restrained** (per impeccable color-strategy taxonomy): tinted neutrals dominate, deep teal carries identity, a single warm ochre accent ≤10% of surface, sage runs as a thin accent thread (Saint icon, gospel label dot). The five parish hues are identifiers, not surfaces — they appear in pills, badges, parish-card borders, never as page backgrounds. Liturgical hues (violet, rouge, rose, or, bleu) are seasonal data, used only by date/liturgical-context.

**Primary — deep teal (`oklch(0.42 0.085 210)` ≈ `#1d5e72`):** the brand spine, validated 2026-05-30 from direction-2 mock. Used on pill-active, link hover, focus ring, brand wordmark accent. _Avoid using teal as a body background_ — that's the cliché. Teal is for interactive surfaces and identity, not pages.

**Secondary — deep sage (`#4a634d`):** the load-bearing color for primary buttons, hero cards, navigation active states. Reaches ≥7:1 against bg-warm. The "committed" color we lean on when we need authority.

**Tertiary — sea-sage (`#79a9a0`):** a cooler sage with a hint of teal, used for the parish-selector secondary state, secondary CTAs.

**Neutrals (always tinted toward sage):**

- `bg` (`#f8faf5`) — page background, slightly cooler.
- `bg-warm` (`#fbfaf4`) — alternate page background, slightly warmer, used on /prier and content-heavy routes.
- `neutral-100` (`#ecefe9`) — used for card-gospel, soft surface containers.
- `surface` (`#ffffff`) — pure white for top-level cards (only when needed; avoid stacking white on white).

**Ink ramp:** `text-primary` (`#1b221c`) for body, `text-secondary` (`#2c3b31`) for less-emphasized prose, `text-muted` (`#5c6b5f`) for metadata. Contrast verified ≥7:1 on bg-warm. **Never use `text-faint` (`#8d9a8f`) for body copy** — only for placeholder text, divider labels, or stamp-style overlays.

**Accent — ochre (`#c99a4d`):** the warm spark. Reserved for high-emphasis micro-moments: countdowns ("dans 2 jours"), liturgical badges, a single decorative cross "✠" on hero cards. Never use it as a background fill larger than a pill. ≤10% of any screen.

**Five parish hues — territorial identity:**

- Bethléem `#c58a3d` (doré ambre)
- Notre-Dame des Enfants `#4a6e94` (bleu marial)
- Caissargues `#8e4a6e` (prune)
- Saint-Pierre `#b14b4b` (rouge martyr)
- Saint-Césaire `#5e8b6f` (vert olivier)

Each parish carries its hue in three places: the active pill in the selector, the border of its parish card on /paroisses, the colored dot in the parish badge anywhere the parish name appears. They never appear as page background. They never mix on the same screen except in the parish selector.

**Liturgical hues** (used by season, governed by liturgical calendar): violet (Avent/Carême), rouge (Pentecôte/martyrs), rose (Gaudete/Laetare), or (fêtes), bleu (Marial), used as 4px dot accents next to date strings, never as fills.

**Semantic:** destructive `#b83b3b`, success `#5e8b6f`.

## 3. Typography · Editorial Serif + Geometric Sans

Two families, three roles:

- **Display (Fraunces, 500):** every h1-h4. A Didone with high stroke contrast and warm humanist curves. Set tight (letter-spacing -0.02em) and large with `text-wrap: balance` to keep lines even. Body weight 500 — never 400 (too thin at display sizes), never 700 (too heavy, brutal).
- **Body (Geist Sans, 400):** all prose, captions, body copy. Geist is a modern geometric sans with neutral character — it lets Fraunces carry the voice while staying invisible. Body size 16px minimum.
- **Mono (Geist Mono, 400):** code, technical data (Liturgy reference codes "Jean 15, 4-9", calendar times in tabular contexts). Used sparingly.

**Scale:**

- Display lg: clamp(28px, 6vw, 48px) — page heroes (h1)
- Display md: clamp(22px, 4.5vw, 36px) — section headlines (h2)
- Display sm: clamp(18px, 3.5vw, 28px) — sub-section titles (h3)
- Subtitle: 18px — card titles (h4)
- Body lg: 16px — primary body
- Body md: 15px / 1.6 — secondary body
- Body sm: 14px — supporting copy
- Caption: 11.5px — image captions, metadata
- Label: 10.5px / 600 / 0.12em / uppercase — eyebrows, section markers, button micro-labels

**Rules:**

- Body line length capped at 65-75ch. On /prier and homily pages enforce `max-width: 65ch`.
- Hierarchy ratio between display steps ≥ 1.25. Verified by the scale above.
- `text-wrap: balance` on h1-h3, `text-wrap: pretty` on long body prose.
- Eyebrows (uppercase tracked labels) **are limited to one per screen and only where a section truly needs a category marker**. Never one above every section (impeccable absolute ban).
- All-caps reserved for ≤4-word labels and badges. Never on body.

## 4. Elevation · Tonal Layering with One Soft Lift

The system is mostly **flat with tonal layering**, not stacked shadows. The bg → neutral-100 → surface hierarchy carries depth via tone; shadows are reserved for elements that float off-page.

Shadow vocabulary (sparingly):

- `sh-1` (`0 1px 2px rgba(28,50,45,.06)`) — borders-as-shadow, list-item separation.
- `sh-2` (`0 1px 3px rgba(28,50,45,.06), 0 4px 12px rgba(28,50,45,.04)`) — default card lift.
- `sh-3` (`0 4px 24px rgba(28,50,45,.08), 0 1px 2px rgba(28,50,45,.04)`) — popovers, dropdowns.
- `sh-hero` (`0 40px 80px -20px rgba(28,50,45,.15)`) — hero cards on the home screen; gives the "this is the day's main moment" lift.

All shadows are tinted with the sage hue (rgba(28,50,45,…)) — never neutral gray. Pure-gray shadows look like a Material clone.

**No glassmorphism as decoration.** The navbar bottom area uses `backdrop-filter: blur(20px)` on a 0.92-opacity background — this is functional (it sits over scrolling content), not decorative.

## 5. Components · Production Patterns

### Navigation: bottom nav (`Aura Bottom Nav`)

Fixed at viewport bottom, 86-92px tall (includes iOS safe area). 5 tabs: Accueil, Prier, Communauté, Notifications, Profil. Active tab uses sage primary color with a tinted background pill behind the icon (rounded.md = 10px). Backdrop blur 20px on bg-warm at 0.92 opacity. **Never re-render** — owned by root layout per CLAUDE.md.

### Parish selector: horizontal pill scroller

Scrollable row at top of /, sticky on scroll. Each parish = a pill with parish name. Active pill = filled with `secondary` deep sage, white text. Inactive = transparent, 1.5px border `border` (sage-tinted), `text-muted`. The selected parish's hue (`paroisse-X`) appears as a 4px-thick bottom underline on the active pill _(planned polish — direction 2 hybrid)._

### Hero card (`/`, prochaine messe)

Filled card on `secondary` deep sage with `neutral-50` text. Background-layered radial gradients (warm ochre top-right + sage-tertiary bottom-left, both at ≤30% opacity) — the Prie en chemin signature warmth without being a "gradient text" anti-pattern. Title in Fraunces 38-42px with the time accent in ochre italic ("Mercredi **18h00**"). Rounded `2xl` (28px).

### Card · gospel / reading-of-the-day

`neutral-100` background, `rounded.xl` (20px), `padding 20px`. Saint name in `label` style (uppercase tracked) with a small `success` sage dot before. Quote in Fraunces italic 18-19px (`text-wrap: pretty`, line-height 1.4). Reference (e.g. "Jean 15, 4-9") at the bottom in `body-sm` `text-muted`.

### Card · vie de la paroisse

`surface` (white) background, 1.5px `border`, `rounded.lg` (14px), `padding 16px`. Icon-square 44px (`rounded.md`, sage-success or rouge for funerals) on the left, content on the right (h4 title, body-sm muted description). Date badge: small pill with `success-soft` background, success text, 11px `body-sm` weight 500.

### Button · primary

`secondary` deep sage background, `neutral-50` text, `rounded.md`, padding 12px 24px. Hover: bg → `text-primary` near-black. Focus: outline 2px sage primary, offset 3px.

### Button · ghost

Transparent background, `text-secondary` color, `rounded.md`. Used as tertiary action (e.g. "Tous les horaires →" inside hero cards).

### Pill · status / category

`rounded.pill`, padding 4px 10px, label-style typography. Color depends on category (success-soft for confirmed, rouge-soft for cancelled, or-soft for liturgical-special).

### Input

`surface` white background, 1.5px `border`, `rounded.md`, padding 12px 14px. Body font 16px (iOS auto-zoom mitigation). Focus: 2px sage primary outline, `border` strengthens to `border-strong`. Label always external, 14px `text-secondary`, 4px gap from input.

### Empty state

Centered, large Fraunces italic h2 ("Aucune annonce pour l'instant"), supporting body-sm in `text-muted`, single ghost-button CTA. No illustration unless the empty state is permanent (`/messagerie` empty, `/notifications` empty). Decorative cross `✠` in `accent` ochre at 0.4 opacity allowed.

### Error state

Same shape as empty state. Headline tone is human, not technical ("Cette page n'a pas pu charger" — not "500 Internal Server Error"). Primary button reloads, secondary link returns home. Stack trace hidden by default.

## 6. Do's and Don'ts

### Do

- Use the existing AURA tokens (`--c-primary`, `--ff-display`, etc.) for any new component. They're already wired to Tailwind via `@theme`.
- Tint shadows with the sage hue, never with neutral gray.
- Cap body line length at 65-75ch — particularly on /prier, /prier/homelies/[slug], any long content page.
- Use the parish-X color only as identifier (pill, dot, border accent). Never as a page or large surface fill.
- Reserve ochre `accent` for ≤10% of any screen — countdowns, liturgical badges, the one decorative cross.
- Use Fraunces 500 for all h1-h4. Never Fraunces 400 (too thin) or 700 (too brutal).
- Use radial-gradient overlays on hero cards to bring Prie en chemin warmth (warm-ochre 25% + sage-tertiary 35%).
- Provide a `prefers-reduced-motion` alternative for every animation.
- Use semantic HTML landmarks (`<main>`, `<nav>`, `<article>`, `<aside>`).

### Don't

- **Don't add a decorative purple/violet gradient** anywhere. Liturgical violet is data, not decoration.
- **Don't add side-stripe borders** (left/right colored borders > 1px) on cards or list items. Absolute ban.
- **Don't use gradient text** (`background-clip: text` on gradient). Single solid color always.
- **Don't add an eyebrow above every section.** One per screen at most. Numbered eyebrows (01 / 02 / 03) are banned outside of literally sequenced flows.
- **Don't stack pure-white cards on white surfaces.** Use `neutral-100` for nested context, or remove the inner card.
- **Don't use `text-faint` for body copy** — its 4.5:1 fails AAA. Reserved for placeholder text only.
- **Don't use Fraunces for body copy.** It's a display face; readability collapses below 18px.
- **Don't introduce a new font family.** We have display + sans + mono and that's the cap.
- **Don't use em-dashes (—)** in copy. Commas, colons, semicolons, periods, parentheses. Also not `--`.
- **Don't write "streamline", "empower", "leverage", "seamless".** Specific verbs only.
- **Don't ship a screen without an empty state and an error state.** Both are part of the spec.
- **Don't re-render the bottom nav.** It lives in the root layout and stays mounted.
- **Don't use modal as first thought.** Inline / progressive disclosure first.
- **Don't paint the entire app sage.** Sage is identity, cream surfaces carry the content.
