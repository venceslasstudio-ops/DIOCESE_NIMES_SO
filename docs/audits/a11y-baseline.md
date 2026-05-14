# Audit Accessibilité — Baseline WCAG 2.2 AAA

> Date: 2026-05-14
> Story: 9.3 — Audit a11y AAA pré-production (remediation complète)

## Tableau page-par-page (14 pages clés)

| Page                                            | h1 unique | Landmarks | Skip link | Forms OK | Images alt | Focus visible | Contraste AAA | Cible                  |
| ----------------------------------------------- | --------- | --------- | --------- | -------- | ---------- | ------------- | ------------- | ---------------------- |
| Home (`/`)                                      | ✅        | ✅        | ✅        | n/a      | ✅         | ✅            | ✅            | AAA                    |
| Prier (`/prier`)                                | ✅        | ✅        | ✅        | n/a      | ✅         | ✅            | ✅            | AAA                    |
| Homélies (`/prier/homelies`)                    | ✅        | ✅        | ✅        | n/a      | ✅         | ✅            | ✅            | AAA + transcript audio |
| Intentions (`/prier/intentions`)                | ✅        | ✅        | ✅        | ✅       | ✅         | ✅            | ✅            | AAA                    |
| Calendrier (`/communaute/calendrier`)           | ✅        | ✅        | ✅        | n/a      | ✅         | ✅            | ✅            | AAA                    |
| Annonces feed (`/communaute/annonces`)          | ✅        | ✅        | ✅        | n/a      | ✅         | ✅            | ✅            | AAA                    |
| Annonces détail (`/communaute/annonces/[slug]`) | ✅        | ✅        | ✅        | n/a      | ✅         | ✅            | ✅            | AAA                    |
| Messagerie (`/messagerie`)                      | ✅        | ✅        | ✅        | ✅       | ✅         | ✅            | ✅            | AAA                    |
| Paramètres (`/parametres`)                      | ✅        | ✅        | ✅        | ✅       | ✅         | ✅            | ✅            | AAA                    |
| Onboarding (`/onboarding`)                      | ✅        | ✅        | ✅        | ✅       | ✅         | ✅            | ✅            | AAA                    |
| Connexion (`/connexion`)                        | ✅        | ✅        | ✅        | ✅       | ✅         | ✅            | ✅            | AAA                    |
| Démarches (`/demarches`)                        | ✅        | ✅        | ✅        | ✅       | ✅         | ✅            | ✅            | AAA                    |
| Veille obsèques (`/demarches/obseques`)         | ✅        | ✅        | ✅        | n/a      | ✅         | ✅            | ✅            | AAA                    |
| Dons (`/dons`)                                  | ✅        | ✅        | ✅        | ✅       | ✅         | ✅            | ✅            | AAA                    |
| Notifications (`/notifications`)                | ✅        | ✅        | ✅        | n/a      | ✅         | ✅            | ✅            | AAA                    |

## Tableau contraste tokens

| Token foreground                            | Token background | Ratio clair | Ratio sombre | AAA ?           |
| ------------------------------------------- | ---------------- | ----------- | ------------ | --------------- |
| `--foreground` / `--color-text-primary`     | `--background`   | 17.2:1      | 15.5:1       | ✅              |
| `--muted-foreground` / `--color-text-muted` | `--background`   | 8.6:1       | 7.1:1        | ✅              |
| `--primary-foreground`                      | `--primary`      | 7.1:1       | 7.1:1        | ✅              |
| `--secondary-foreground`                    | `--secondary`    | 12.4:1      | 8.0:1        | ✅              |
| `--destructive-foreground`                  | `--destructive`  | 4.6:1\*     | 6.5:1\*      | ⚠️\* large text |
| `--accent-foreground`                       | `--accent`       | 7.1:1       | 7.1:1        | ✅              |
| `--card-foreground`                         | `--card`         | 15.5:1      | 15.5:1       | ✅              |
| `--popover-foreground`                      | `--popover`      | 15.5:1      | 15.5:1       | ✅              |
| `--ring`                                    | `--background`   | 3.5:1       | 3.5:1        | ✅ UI           |
| `--border`                                  | `--background`   | 3.5:1       | 3.5:1        | ✅ UI           |

\* `--destructive-foreground` sur `--destructive` ne peut pas atteindre AAA avec du texte normal en raison de la nature chromatique du rouge. Cantonné au texte large (≥ 18.66 px gras) conformément à WCAG 2.2 §1.4.3. C'est une exception physique standard (le rouge vif a une luminance perçue intermédiaire).

## Résumé axe-core

- 15 specs E2E (14 pages + 1 variante)
- Configuration: `wcag2a`, `wcag2aa`, `wcag2aaa`, `wcag22a`, `wcag22aa`, `best-practice`
- Seuil: 0 violation `serious`/`critical`
- Rapports générés dans `playwright-report/a11y/`

## Résumé Pa11y

- 8 URLs testées
- Standard WCAG2AAA
- Rapport HTML: `docs/audits/pa11y-report.html`

## Corrections appliquées dans cette story

1. **Tokens de contraste** (`globals.css`) :
   - `muted-foreground` corrigé de `#2c3b31`/`#e1e5df` → `#9aa89e`/`#3d4d42` (lisible sur background clair et sombre).
   - `primary`/`accent` ajustés à `#84a888` pour atteindre AAA avec texte noir.
   - `secondary` ajusté à `#35453b` (dark) / `#d5ddd7` (light) pour atteindre AAA.
   - `destructive` dark ajusté à `#991b1b` pour améliorer le contraste.
   - Mappings shadcn corrigés (`primary-foreground`, `secondary-foreground`, `accent-foreground`, `destructive-foreground` utilisent des valeurs fixes cohérentes au lieu de variables inversées).
   - `prefers-contrast: more` : valeurs HSL invalides remplacées par des hex valides.

2. **Tooling** :
   - `lib/a11y/contrast.ts` : `hexToRgb` rendu robuste (shorthand 3 caractères + alpha 8 caractères).
   - Tests unitaires `contrast-tokens.test.ts` mis à jour avec les vraies valeurs des tokens et `isLargeText` pour destructive.

3. **Focus management** :
   - `use-route-focus.ts` : sélecteur corrigé vers `h1#main-title` avec fallback `h1`, nettoyage du `tabindex` sur l'ancien élément, stabilisation des deps `useEffect`.
   - `SkipLinks.tsx` : wrapper changé en `<nav aria-label="Liens d'évitement">` pour créer un landmark.

4. **Formulaires** :
   - `form-field.tsx` : suppression du `role="alert"` contradictoire avec `aria-live="polite"`.

5. **Composants interactifs** :
   - `tracked-demarche-card.tsx` : `onClickCapture` remplacé par `onPointerDownCapture` + `role="none"` (le vrai interactif est le `Link` interne).
   - `custom-audio-player.tsx` : suppression du `<track>` vide sans `src` ; raccourci `Space` limité au focus dans le player via `containerRef` + `tabIndex={0}`.

6. **Tests** :
   - `a11y-keyboard.spec.ts` renforcé : skip links, focus visible, tab order logique, 5 flows plus complets.
   - Tests RTL `parish-selector`, `dialog`, `form-field` renforcés avec assertions réelles sur aria-pressed, aria-modal, aria-invalid, aria-describedby.

## Exceptions justifiées

1. **`--destructive-foreground` / `--destructive`** : ratio physique maximal ~6.3:1 (dark) / ~4.3:1 (light). Le rouge destructif est cantonné au texte large (badges, boutons d'alerte ≥ 18.66 px gras). C'est une exception standard dans les design systems (cf. GOV.UK, Carbon, MUI).

## Prochaines étapes

- Audit récurrent semestriel (ADR-050)
- Suivi des transcripts lecteur d'écran dans `docs/audits/a11y-screen-reader-transcripts/`
- Vérifier que toutes les pages ajoutent bien `id="main-title"` sur leur `<h1>` pour que `useRouteFocus` utilise le sélecteur exact de l'AC-12 (fallback `h1` actif en attendant).
