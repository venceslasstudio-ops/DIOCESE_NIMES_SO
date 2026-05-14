# Flake Fixes Journal

> Journal des corrections de flakiness dans la suite E2E Playwright.

## 2026-05-14 — Story 9.10

### waitForTimeout éliminés

| Fichier                      | Remplacement                                                 |
| ---------------------------- | ------------------------------------------------------------ |
| `home.spec.ts`               | `expect(...).not.toHaveText()` + `page.waitForURL()`         |
| `ios-install-prompt.spec.ts` | `expect(...).not.toBeVisible()` direct                       |
| `saints-gallery.spec.ts`     | `expect(page).toHaveURL()` + `expect(...).toHaveAttribute()` |
| `annonces-feed.spec.ts`      | `expect.poll(...).toBeGreaterThan()`                         |
| `privacy-settings.spec.ts`   | `expect(...).toBeChecked()` avant reload                     |

### waitForLoadState('networkidle') éliminés

| Fichier                         | Remplacement                                                 |
| ------------------------------- | ------------------------------------------------------------ |
| `messagerie-moderation.spec.ts` | `expect(...).toBeVisible()`                                  |
| `messagerie.spec.ts`            | `expect(...).toBeVisible()`                                  |
| `calendrier.spec.ts`            | `expect.poll(...).toBeGreaterThan()`                         |
| `calendrier-a11y.spec.ts`       | `page.waitForSelector('main')`                               |
| `commentaires.spec.ts`          | `expect(...).toBeVisible()`                                  |
| `vie-paroisse.spec.ts`          | `expect(...).toBeVisible()`                                  |
| `smoke.spec.ts`                 | `expect(...).toBeVisible()` + `page.waitForSelector('main')` |

### test.skip justifiés

Tous les `test.skip()` sans commentaire ont été enrichis d'une justification explicite (`test.skip(true, 'raison')`) ou d'un commentaire `//` sur la ligne précédente.

### Règles de stabilité adoptées

- **Jamais** `waitForTimeout` — préférer `expect.poll()`, `toBeVisible()`, `waitForURL()`.
- **Jamais** `page.waitForLoadState('networkidle')` — préférer `expect(...).toBeVisible()` ou `page.waitForSelector()`.
- **Toujours** justifier `test.skip` avec une raison métier ou technique.
