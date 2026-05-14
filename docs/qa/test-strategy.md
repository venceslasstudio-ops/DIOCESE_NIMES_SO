# Stratégie de test

## Pyramide

- **Unit (Vitest)** : 70% — `lib/*`, helpers, pure functions
- **Integration (Vitest)** : 20% — API routes, hooks, flows métier
- **E2E (Playwright)** : 10% — 27 user flows × 7 devices

## Tooling

| Couche      | Framework  | Config                         |
| ----------- | ---------- | ------------------------------ |
| Unit        | Vitest     | `vitest.config.unit.ts`        |
| Integration | Vitest     | `vitest.config.integration.ts` |
| E2E         | Playwright | `playwright.config.ts`         |

## Fixtures

- Auth : `tests/e2e/.auth/setup.ts` (6 rôles)
- Mocks : `tests/e2e/fixtures/mocks.ts`
- Clock : `tests/e2e/fixtures/clock.ts`

## Dette technique

- 0 `waitForTimeout`
- 0 `test.only` en CI
- JWT forgés, pas de vrai SMTP
