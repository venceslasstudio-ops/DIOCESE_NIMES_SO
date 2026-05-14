# Guide Accessibilité — Contributeurs

## Engagement

Cette plateforme vise **WCAG 2.2 niveau AAA** partout où raisonnable, avec **AA strict** comme plancher minimum.

## Checklist auto-revue (PR)

Avant d'ouvrir une PR, vérifie :

- [ ] Tous les `<img>` ont un `alt` descriptif (ou `alt=""` si décoratif)
- [ ] Aucun `<div onClick>` sans `role="button"` + `tabIndex={0}` + `onKeyDown`
- [ ] Aucun `outline: none` sans `:focus-visible` substitut
- [ ] Tous les `<input>` / `<textarea>` / `<select>` ont un `<label>` associé
- [ ] Un seul `<h1>` par page, pas de saut de niveau (h1 → h3 interdit)
- [ ] Les modals ferment avec `Escape` et restaurent le focus
- [ ] Les toasts critiques utilisent `aria-live="assertive"`, les autres `"polite"`
- [ ] Le dark mode ne casse pas les contrastes (tester `data-theme="light"`)

## Lancer les tests a11y en local

```bash
# Tests E2E axe-core (15 specs)
pnpm test:e2e:a11y

# Pa11y CI (8 URLs)
pnpm a11y:pa11y

# Tests unitaires contraste + composants
pnpm test
```

## Outils

- **axe-core** : règles WCAG automatisées via Playwright
- **Pa11y** : audit complémentaire HTML + CLI
- **eslint-plugin-jsx-a11y** : détection statique des erreurs JSX

## Transcripts lecteur d'écran

Les transcripts manuels sont dans :
`docs/audits/a11y-screen-reader-transcripts/`

## Références

- [WCAG 2.2](https://www.w3.org/TR/WCAG22/)
- [RGAA 4.1](https://accessibilite.numerique.gouv.fr/)
- [ADR-050 — Décision architecture WCAG AAA](docs/decisions/ADR-050-wcag22-aaa-target-aa-fallback.md)
