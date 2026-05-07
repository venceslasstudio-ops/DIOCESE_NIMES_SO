# Guide de tests — Paroisse Nîmes Sud-Ouest

## Pyramide de tests

```
       ┌──────────┐
       │   E2E    │  ← Playwright (parcours users critiques)
       │  ~10-20  │     tests/e2e/**/*.spec.ts
       ├──────────┤
       │ Integ.   │  ← Vitest node (Payload, DB, API)
       │  ~30-50  │     tests/integration/**/*.test.ts
       ├──────────┤
       │  Unit    │  ← Vitest jsdom (lib/, components feuilles)
       │  ~150+   │     lib/**/*.test.ts, components/**/*.test.tsx
       └──────────┘
```

## Commandes disponibles

| Commande               | Description                                      |
| ---------------------- | ------------------------------------------------ |
| `pnpm test`            | Lance tous les tests Vitest (unit + integration) |
| `pnpm test:watch`      | Mode watch interactif                            |
| `pnpm test:cov`        | Tests unit avec rapport de couverture (gate CI)  |
| `pnpm test:e2e`        | Lance les tests Playwright (serveur dev requis)  |
| `pnpm test:e2e:ui`     | Interface visuelle Playwright                    |
| `pnpm test:e2e:report` | Affiche le dernier rapport HTML Playwright       |
| `pnpm test:all`        | `test:cov` + `test:e2e`                          |

## Seuils de couverture (CI gate)

| Périmètre       | Lines | Functions | Branches |
| --------------- | ----- | --------- | -------- |
| Global          | 70%   | 70%       | 70%      |
| `lib/**`        | 90%   | 90%       | 90%      |
| `hooks/**`      | 85%   | 85%       | 85%      |
| `components/**` | 60%   | 60%       | 60%      |

La CI échoue si `pnpm test:cov` ne respecte pas ces seuils.

## Écrire un test unitaire

Les tests vivent à côté de leur source :

```
lib/payload/access.ts
lib/payload/access.test.ts   ← test ici
```

Structure minimale :

```ts
// @ts-nocheck
import { describe, it, expect } from 'vitest'
import { maFonction } from './mon-fichier'

describe('maFonction', () => {
  it('happy path', () => {
    expect(maFonction('input')).toBe('expected')
  })

  it('edge case : entrée vide', () => {
    expect(maFonction('')).toBeNull()
  })

  it('erreur : argument invalide', () => {
    expect(() => maFonction(null)).toThrow()
  })
})
```

## Mocks disponibles

| Import                   | Usage                                        |
| ------------------------ | -------------------------------------------- |
| `@/tests/mocks/payload`  | `mockPayload()`, `mockPaginatedResult()`     |
| `@/tests/mocks/supabase` | `mockSupabaseClient()`, `mockSupabaseUser()` |
| `@/tests/mocks/email`    | `mockResend()`                               |
| `@/tests/mocks/logger`   | `mockLogger()`                               |

## Fixtures disponibles

| Import                      | Usage                                            |
| --------------------------- | ------------------------------------------------ |
| `@/tests/fixtures/parishes` | `fixtureParoisses`, `fixtureBethleem`, etc.      |
| `@/tests/fixtures/users`    | `fixtureSuperAdmin`, `fixtureContributeur`, etc. |

## Mocks globaux (setup.ts)

`tests/setup.ts` configure automatiquement :

- `server-only` → module vide (les Server Components l'utilisent comme guard RSC)
- `react.cache` → fonction identité (pas de memoïsation en tests)
- `next/navigation` → router mocké (useRouter, usePathname, redirect…)
- `next/headers` → cookies et headers mockés
- `next/cache` → revalidateTag mocké (spy-able via `vi.mocked`)

## Tester du code Payload

On ne teste **pas** Payload lui-même, on teste **notre** logique métier.
Le pattern standard :

```ts
import { vi, describe, it, expect, beforeEach } from 'vitest'
import { mockPayload, mockPaginatedResult } from '@/tests/mocks/payload'

vi.mock('payload', () => ({ getPayload: vi.fn() }))
vi.mock('@payload-config', () => ({ default: {} }))

import { getPayload } from 'payload'
import { maFonctionPayload } from './ma-fonction'

describe('maFonctionPayload', () => {
  beforeEach(() => {
    const payload = mockPayload()
    vi.mocked(getPayload).mockResolvedValue(payload as never)
    payload.find.mockResolvedValue(mockPaginatedResult([{ id: 1, slug: 'bethleem' }]))
  })

  it('retourne le bon résultat', async () => {
    const result = await maFonctionPayload('bethleem')
    expect(result).toBeDefined()
  })
})
```

## Tester du code WebGL

WebGL n'est pas dispo en jsdom sans le package `canvas`. Solution :

```ts
const canvas = {
  getContext: vi.fn().mockReturnValue(null), // simule css-fallback
}
vi.spyOn(document, 'createElement').mockReturnValue(canvas as never)
```

## Tests E2E (Playwright)

Les tests E2E requièrent un serveur en cours :

```bash
# En local : pnpm dev doit tourner en parallèle, ou :
pnpm test:e2e  # lance pnpm dev automatiquement via webServer

# Cibler un navigateur :
pnpm test:e2e --project="Desktop Chrome"

# Mode debug :
pnpm test:e2e --debug

# Voir le rapport :
pnpm test:e2e:report
```

Les tests E2E sont dans `tests/e2e/**/*.spec.ts` et testent les parcours critiques :

- `health.spec.ts` — `/api/health` répond
- `navigation.spec.ts` — les 5 onglets principaux sont accessibles
- `pwa-install.spec.ts` — manifest valide, API service worker disponible
- `auth.spec.ts` — endpoints auth répondent correctement
- `admin-access.spec.ts` — Payload CMS `/admin` protégé et accessible

## Conventions

- `describe.skip` → interdit en dehors des placeholders (story 1.15)
- `it.only` → interdit (bloque les autres tests en CI)
- Les tests de `lib/**` doivent atteindre 90% de couverture
- `@ts-nocheck` autorisé dans les fichiers test (logique de mock complexe)
- Nommer les tests en français (cohérence avec le projet)
