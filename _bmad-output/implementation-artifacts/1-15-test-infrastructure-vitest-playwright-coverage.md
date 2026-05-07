# Story 1.15 : Test infrastructure (Vitest + Playwright + coverage 70%)

Status: ready-for-dev

## Story

En tant que **développeur principal**,
je veux **une pyramide de tests complète : Vitest pour les unit/integration (lib/, hooks Payload, validators), Playwright pour les E2E (parcours critiques sur 3 navigateurs + mobile emulation), et un gate de coverage 70% global / 90% sur lib/ qui bloque les PRs**,
afin que **les régressions soient détectées immédiatement quand chaque story est sous-traitée à un Opus 4.7 isolé, et que la confiance dans le code reste haute malgré le rythme de vibe coding**.

## Acceptance Criteria

1. **AC-1** Vitest installé et configuré pour 2 projects :
   - `unit` : jsdom env, pour `lib/**/*.test.ts(x)`, `components/**/*.test.tsx`
   - `integration` : node env, pour `tests/integration/**/*.test.ts` (tests Payload, DB, API)
   - Workspace `vitest.workspace.ts` qui expose les 2 projects
2. **AC-2** Configuration Vitest :
   - `coverage`: provider `v8`, reporter `text + html + lcov`, exclude `node_modules`, `.next`, `_bmad*`, `app/**`, `payload-types.ts`, `*.config.*`, `tests/**`
   - Globals `false` (import explicite des helpers Vitest)
   - Setup file `tests/setup.ts` avec mocks React, mocks Next.js (`next/navigation`, `next/headers`)
3. **AC-3** Mocks fournis :
   - `tests/mocks/payload.ts` : factory mockée pour `getPayloadHMR`, `payload.find`, etc.
   - `tests/mocks/supabase.ts` : factory pour Supabase client mocked
   - `tests/mocks/email.ts` : Resend mocked
   - `tests/mocks/logger.ts` : silent logger
   - `tests/fixtures/parishes.ts` : 5 paroisses fixtures
   - `tests/fixtures/users.ts` : 6 users fixtures (un par rôle)
4. **AC-4** Coverage gate :
   - **Global** : 70% lines, 70% functions, 70% branches
   - **`lib/**`** : 90% (logique métier critique)
   - **`hooks/**`** : 85%
   - **`components/**`** : 60% (UI peut être testée en E2E aussi)
   - Coverage gate dans `vitest.config.ts` `coverage.thresholds`
   - CI job `test:cov` échoue si seuils non atteints
5. **AC-5** Playwright installé pour E2E :
   - `pnpm dlx playwright install --with-deps chromium webkit firefox`
   - Config `playwright.config.ts` :
     - 4 projets : Desktop Chrome, Desktop WebKit, Desktop Firefox, Mobile Chrome (Pixel 7), Mobile Safari (iPhone 14)
     - `baseURL` : `http://localhost:3000`
     - `webServer` : lance `pnpm dev` ou `pnpm start` selon env
     - `reporter`: html + github
     - Retries: 2 en CI, 0 en local
     - Timeout: 30s par test, 5s par action
6. **AC-6** Setup Playwright :
   - `tests/e2e/fixtures/auth.ts` : helper `loginAsRole(page, role)` qui crée une session via Supabase Auth Admin API
   - `tests/e2e/fixtures/db.ts` : reset DB avant chaque suite via Payload Local API
   - `tests/e2e/fixtures/seed.ts` : seed minimal pour E2E (1 paroisse, 1 user de chaque rôle)
7. **AC-7** Tests unit écrits pour les helpers déjà créés :
   - `lib/payload/access.test.ts` (cf. story 1.7) : 6 cas par fonction
   - `lib/payload/serialize.test.ts` (cf. story 1.9) : Date, Buffer, undefined, nested
   - `lib/payload/lexical.test.ts` (cf. story 1.9) : 5 cas
   - `lib/payload/where.test.ts` (cf. story 1.9) : helpers Where
   - `lib/payload/paginate.test.ts`
   - `lib/medias/sanitize-svg.test.ts` (cf. story 1.8) : 3 cas
   - `lib/auth/getCurrentUser.test.ts` : mock Supabase + Payload
   - `lib/navbar/detectWebgl.test.ts` (cf. story 1.10) : mock canvas
   - `lib/validation/horaires.test.ts` (cf. story 1.6) : Zod schema
8. **AC-8** Tests E2E écrits (smoke) :
   - `tests/e2e/auth.spec.ts` : login Magic Link mocké, login Google mocké, logout
   - `tests/e2e/admin-access.spec.ts` : super-admin entre dans `/admin`, utilisateur basique → 403
   - `tests/e2e/navigation.spec.ts` : naviguer entre les 5 onglets (test perf inclus story 1.11)
   - `tests/e2e/pwa-install.spec.ts` : manifest valide, SW registered (Chromium only)
   - `tests/e2e/health.spec.ts` : `/api/health` retourne 200
9. **AC-9** Scripts npm finalisés (depuis stub story 1.1) :
   - `"test": "vitest run"`
   - `"test:watch": "vitest"`
   - `"test:cov": "vitest run --coverage"`
   - `"test:e2e": "playwright test"`
   - `"test:e2e:ui": "playwright test --ui"`
   - `"test:e2e:report": "playwright show-report"`
   - `"test:all": "pnpm test:cov && pnpm test:e2e"`
10. **AC-10** Pre-commit hook : si fichiers `**/*.test.ts(x)` ou `lib/**` ou `components/**` modifiés, run `vitest related --run` (test des fichiers liés seulement).
11. **AC-11** GitHub Actions étendu (story 1.13) :
    - Job `test:unit` : `pnpm test:cov` + upload coverage artifact
    - Job `test:e2e` : `pnpm test:e2e` (chromium only en CI pour vitesse, full sur tag)
    - Coverage badge dans README
12. **AC-12** Documentation `docs/testing.md` : pyramide, conventions, helpers disponibles, comment écrire un test, comment debug.
13. **AC-13** Tests validés en local : `pnpm test:cov` passe, `pnpm test:e2e` passe (peut nécessiter Chromium installé).

## Tasks / Subtasks

- [ ] **Task 1 — Vitest install + config** (AC: #1, #2, #4)
  - [ ] 1.1 `pnpm add -D vitest @vitest/coverage-v8 @vitest/ui jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event`
  - [ ] 1.2 Créer `vitest.workspace.ts`
  - [ ] 1.3 Créer `vitest.config.unit.ts` (jsdom)
  - [ ] 1.4 Créer `vitest.config.integration.ts` (node)
  - [ ] 1.5 Créer `tests/setup.ts`

- [ ] **Task 2 — Mocks & fixtures** (AC: #3)
  - [ ] 2.1 Créer `tests/mocks/payload.ts` (factory mockée)
  - [ ] 2.2 Créer `tests/mocks/supabase.ts`
  - [ ] 2.3 Créer `tests/mocks/email.ts`
  - [ ] 2.4 Créer `tests/mocks/logger.ts`
  - [ ] 2.5 Créer `tests/fixtures/parishes.ts`, `users.ts`

- [ ] **Task 3 — Tests unit écrits** (AC: #7)
  - [ ] 3.1 Activer les placeholders posés en stories 1.6-1.10
  - [ ] 3.2 Compléter chaque test avec cas couvrants : happy path + 1-2 edge cases + erreur

- [ ] **Task 4 — Playwright** (AC: #5, #6)
  - [ ] 4.1 `pnpm add -D @playwright/test`
  - [ ] 4.2 `pnpm exec playwright install --with-deps`
  - [ ] 4.3 Créer `playwright.config.ts`
  - [ ] 4.4 Créer fixtures `tests/e2e/fixtures/`

- [ ] **Task 5 — Tests E2E écrits** (AC: #8)
  - [ ] 5.1 `tests/e2e/auth.spec.ts`
  - [ ] 5.2 `tests/e2e/admin-access.spec.ts`
  - [ ] 5.3 `tests/e2e/navigation.spec.ts`
  - [ ] 5.4 `tests/e2e/pwa-install.spec.ts`
  - [ ] 5.5 `tests/e2e/health.spec.ts`

- [ ] **Task 6 — Scripts & hooks** (AC: #9, #10)
  - [ ] 6.1 Mettre à jour `package.json` scripts
  - [ ] 6.2 Étendre `lint-staged` config

- [ ] **Task 7 — CI** (AC: #11)
  - [ ] 7.1 Étendre `.github/workflows/ci.yml`
  - [ ] 7.2 Coverage upload (codecov ou GitHub artifact)
  - [ ] 7.3 Badge dans README

- [ ] **Task 8 — Doc** (AC: #12)
  - [ ] 8.1 `docs/testing.md`

## Dev Notes

### Pyramide de tests

```
       ┌──────────┐
       │   E2E    │  ← Playwright (parcours users critiques)
       │  ~10-20  │
       ├──────────┤
       │ Integ.   │  ← Vitest node (Payload, DB, API)
       │  ~30-50  │
       ├──────────┤
       │  Unit    │  ← Vitest jsdom (lib/, components feuilles)
       │  ~150+   │
       └──────────┘
```

### Mocking Payload

Pattern : on ne teste **pas** Payload lui-même (c'est testé upstream). On teste **notre** logique. Donc :

```ts
// tests/mocks/payload.ts
export const mockPayload = () => ({
  find: vi.fn(),
  findOne: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  delete: vi.fn(),
  findGlobal: vi.fn(),
})

vi.mock('@/lib/payload/getPayloadHMR', () => ({
  getPayload: () => Promise.resolve(mockPayload()),
}))
```

### Pourquoi 90% sur lib/ et 60% sur components/

- `lib/` = logique métier pure → test avec coverage élevé (rapide à tester, critique)
- `components/` = UI → test partiellement en unit (Click handler, state) + en E2E pour le rendu complet

### Tests Payload integration

Pour les tests integration, on utilise une **DB Postgres locale** dédiée (Docker ou Supabase local). Pattern :

```ts
beforeAll(async () => {
  await resetDatabase() // truncate + seed minimal
  payload = await getPayload()
})

afterEach(async () => {
  await truncateAllExceptAdmin()
})
```

### Pièges à éviter

- ❌ Ne **PAS** tester Payload directement (les tests d'intégration testent des **scénarios** : "un contributeur peut publier sur sa paroisse" — pas "Payload create marche")
- ❌ Ne **PAS** mocker excessivement (mocker `react`, `next` etc. → test inutile)
- ❌ Ne **PAS** lancer Playwright sans `pnpm build` (en CI) — slow mais nécessaire pour tester le bundle prod
- ❌ Ne **PAS** ignorer les tests flaky — fix-les ou skip-les explicitement
- ❌ Ne **PAS** committer des tests `it.only` ou `describe.skip`

### Stratégie pour les tests qui dépendent de WebGL

WebGL n'est pas dispo en jsdom. Options :
1. Mock `getContext('webgl')` retourne null (test fallback CSS)
2. Run test E2E sur Chrome avec WebGL activé (oracle pour le code WebGL)

Pour les tests unit, mock systématique. Le rendering effectif testé en E2E manuel + Lighthouse.

### Project Structure Notes

```
vitest.workspace.ts
vitest.config.unit.ts
vitest.config.integration.ts
playwright.config.ts
tests/
  setup.ts
  mocks/
    payload.ts
    supabase.ts
    email.ts
    logger.ts
  fixtures/
    parishes.ts
    users.ts
  integration/
    [...].test.ts
  e2e/
    fixtures/
      auth.ts
      db.ts
      seed.ts
    auth.spec.ts
    admin-access.spec.ts
    navigation.spec.ts
    pwa-install.spec.ts
    health.spec.ts
docs/testing.md
```

### References

- [Source: User-defined: "Test pyramid complète"]
- [Source: .claude/PRD.md NFR-07]
- Vitest : https://vitest.dev/
- Playwright : https://playwright.dev/
- @testing-library/react : https://testing-library.com/docs/react-testing-library/intro

### Library/Framework Requirements

- `vitest@^2.x`, `@vitest/coverage-v8@^2.x`, `@vitest/ui`
- `@testing-library/react@^16`, `@testing-library/jest-dom`, `@testing-library/user-event`
- `jsdom@^25`
- `@playwright/test@^1.48`

### Testing Requirements

- Cette story EST l'infra de test. Sa propre validation = Tasks 3+5 + CI vert.

## Dev Agent Record

### Agent Model Used
### Debug Log References
### Completion Notes List
### File List
