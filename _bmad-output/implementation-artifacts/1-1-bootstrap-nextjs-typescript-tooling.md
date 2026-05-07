# Story 1.1 : Bootstrap Next.js 15 + TypeScript strict + tooling

Status: in-progress

## Story

En tant que **développeur principal (Samy)**,
je veux **un repo Next.js 15 (App Router) initialisé avec TypeScript strict, ESLint, Prettier, Husky, lint-staged et la structure de dossiers définie dans `CLAUDE.md`**,
afin que **toutes les stories suivantes puissent s'appuyer sur un socle conforme aux conventions, vérifié automatiquement à chaque commit, et reproductible**.

## Acceptance Criteria

1. **AC-1** Le projet est initialisé avec `pnpm create next-app@latest` (Next.js **15.x**, App Router, TypeScript, src/ désactivé) — `pnpm` est l'unique gestionnaire de packages, npm/yarn interdits (un `.npmrc` avec `engine-strict=true` empêche l'usage des autres).
2. **AC-2** TypeScript est en mode strict : `"strict": true`, `"noUncheckedIndexedAccess": true`, `"noImplicitOverride": true`, `"forceConsistentCasingInFileNames": true`, `"target": "ES2022"`, `"moduleResolution": "Bundler"`. Aucune erreur `tsc --noEmit`.
3. **AC-3** ESLint configuré avec `eslint-config-next` + `@typescript-eslint/strict-type-checked` + `eslint-plugin-tailwindcss` + `eslint-plugin-jsx-a11y` (recommended). La règle `@typescript-eslint/no-explicit-any` est **error**, `react/jsx-no-leaked-render` est **error**, `jsx-a11y/recommended` actif. `pnpm lint` retourne 0 erreur.
4. **AC-4** Prettier configuré avec `prettier-plugin-tailwindcss` (tri auto des classes), `printWidth: 100`, `singleQuote: true`, `semi: false`, `trailingComma: "all"`, fichier `.prettierignore` qui exclut `node_modules`, `.next`, `_bmad-output`, `_bmad`, `public/sw.js`. `pnpm format` reformate sans diff.
5. **AC-5** Husky + lint-staged sont installés et exécutent sur `git commit` : `eslint --fix`, `prettier --write`, et `tsc --noEmit` (sur le projet entier, pas par fichier — TS est cross-file). Un commit qui échoue les checks est refusé.
6. **AC-6** La structure de dossiers définie dans `CLAUDE.md` est créée à vide (avec `.gitkeep`) :
   ```
   app/(frontend)/, app/(payload)/, app/api/
   collections/, hooks/, components/{navbar,ui,parish-selector,feed,calendar,onboarding},
   lib/{supabase,aelf,push,utils}/, public/icons/
   ```
7. **AC-7** Les scripts npm dans `package.json` couvrent : `dev`, `build`, `start`, `lint`, `lint:fix`, `format`, `format:check`, `typecheck`, `test`, `test:watch`, `test:cov`, `test:e2e` (les commandes pointent sur les outils installés en stories ultérieures, mais sont déjà déclarées avec un placeholder qui n'échoue pas — ex. `"test": "echo 'configured in story 1.15'"`).
8. **AC-8** Un fichier `.editorconfig` impose `indent_style=space, indent_size=2, end_of_line=lf, charset=utf-8, insert_final_newline=true, trim_trailing_whitespace=true`.
9. **AC-9** `.gitignore` exclut `node_modules`, `.next`, `.env*` (sauf `.env.example`), `coverage`, `playwright-report`, `test-results`, `_bmad-output/test-artifacts/screenshots/*`, `*.tsbuildinfo`, `.DS_Store`.
10. **AC-10** Le `README.md` racine décrit en 30 lignes : nom projet, prérequis (Node 20+, pnpm 9+), commandes `pnpm install` / `pnpm dev` / `pnpm build`, lien vers `_bmad/`, mention du domaine cible `nimes-sud.catholique.fr` (pas encore actif).
11. **AC-11** Le repo build localement (`pnpm build`) sans erreur — la home page par défaut est OK, l'app démarre sur `http://localhost:3000`.
12. **AC-12** Un commit `chore: initial bootstrap` est créé sur `main` avec tout le scaffolding ci-dessus.

## Tasks / Subtasks

- [ ] **Task 1 — Initialisation du projet** (AC: #1, #2, #11)
  - [ ] 1.1 Vérifier que `node --version` ≥ 20 et `pnpm --version` ≥ 9 (sinon installer via `corepack enable && corepack prepare pnpm@latest --activate`)
  - [ ] 1.2 Lancer `pnpm create next-app@latest .` avec : TypeScript=Yes, ESLint=Yes, Tailwind=Yes (sera reconfigué Tailwind 4 en story 1.2), src/ dir=No, App Router=Yes, Turbopack=No (compat Cloudflare adapter), import alias `@/*`
  - [ ] 1.3 Mettre à jour `tsconfig.json` avec les flags stricts complets (cf. AC-2)
  - [ ] 1.4 Ajouter `.npmrc` avec `engine-strict=true` et `auto-install-peers=true`
  - [ ] 1.5 Vérifier `pnpm dev` lance le serveur sans erreur

- [ ] **Task 2 — Linting & formatting** (AC: #3, #4)
  - [ ] 2.1 `pnpm add -D eslint @typescript-eslint/parser @typescript-eslint/eslint-plugin eslint-plugin-tailwindcss eslint-plugin-jsx-a11y eslint-config-next`
  - [ ] 2.2 Créer `eslint.config.mjs` (flat config, ESLint 9) avec extends `next/core-web-vitals`, `next/typescript`, `@typescript-eslint/strict-type-checked`, `@typescript-eslint/stylistic-type-checked`, `tailwindcss/recommended`, `jsx-a11y/recommended`. Surchages : `@typescript-eslint/consistent-type-imports`, `@typescript-eslint/no-unused-vars` avec pattern `^_` ignoré.
  - [ ] 2.3 `pnpm add -D prettier prettier-plugin-tailwindcss`
  - [ ] 2.4 Créer `.prettierrc.mjs` avec config AC-4
  - [ ] 2.5 Créer `.prettierignore`
  - [ ] 2.6 Vérifier `pnpm lint` et `pnpm format:check` passent

- [ ] **Task 3 — Git hooks** (AC: #5)
  - [ ] 3.1 `pnpm add -D husky lint-staged`
  - [ ] 3.2 `pnpm exec husky init`
  - [ ] 3.3 Configurer `.husky/pre-commit` pour exécuter `pnpm exec lint-staged && pnpm exec tsc --noEmit`
  - [ ] 3.4 Configurer `lint-staged` dans `package.json` (`*.{ts,tsx}`: eslint+prettier, `*.{json,md,yml}`: prettier)
  - [ ] 3.5 Tester avec un commit volontairement cassant pour valider le rejet

- [ ] **Task 4 — Structure de dossiers conforme CLAUDE.md** (AC: #6)
  - [ ] 4.1 Créer tous les dossiers listés (cf. CLAUDE.md "Structure du projet")
  - [ ] 4.2 Ajouter `.gitkeep` dans chaque dossier vide
  - [ ] 4.3 Créer `app/(frontend)/layout.tsx` minimal et déplacer `app/page.tsx` dedans
  - [ ] 4.4 Créer un `app/(frontend)/page.tsx` placeholder qui affiche "Paroisse Nîmes Sud-Ouest — coming soon"

- [ ] **Task 5 — Scripts npm & metadata** (AC: #7, #10, #11, #12)
  - [ ] 5.1 Mettre à jour `package.json` avec tous les scripts (cf. AC-7)
  - [ ] 5.2 Ajouter le champ `"engines": { "node": ">=20", "pnpm": ">=9" }`
  - [ ] 5.3 Ajouter `"name": "paroisse-nimes-sud-ouest"`, `"private": true`, `"version": "0.0.1"`
  - [ ] 5.4 Créer le `README.md` racine (cf. AC-10)
  - [ ] 5.5 Créer `.editorconfig` (cf. AC-8)
  - [ ] 5.6 Vérifier `.gitignore` (cf. AC-9), Next.js en génère un de base — compléter avec les entrées BMad et tests
  - [ ] 5.7 `pnpm build` doit réussir
  - [ ] 5.8 Commit `chore: initial bootstrap (story 1.1)`

## Dev Notes

### Contexte projet (rappel)

- **Stack figée** : Next.js 15 App Router · TypeScript strict · Tailwind 4 (sera ré-installée en story 1.2) · Payload CMS v3 (story 1.3) · Supabase (DB + Auth + Storage) · Cloudflare Pages · pnpm 9+ · Node 20+.
- **Public cible** : paroissiens 50-80 ans (mobile-first, gros texte, simplicité) + jeunes paroissiens (PWA moderne).
- **Contraintes non-négociables** : Lighthouse 90+ mobile, WCAG AAA, multi-paroisse cloisonné, navbar Liquid Glass sans freeze (story 1.10/1.11).
- **Dev solo + Claude Code (vibe coding)** : chaque story sera ensuite sous-traitée à une instance Claude Opus 4.7 isolée — d'où l'importance de la rigueur des AC ici.

### Pourquoi cette story est critique

Cette story pose les **garde-fous automatiques** qui empêchent les régressions silencieuses pendant le vibe coding. Sans Husky + lint-staged + tsc strict, des erreurs vont s'accumuler dans le repo entre chaque story. La règle d'or : **on ne commit jamais du TypeScript qui ne compile pas**.

### Choix techniques explicites

- **`tsc --noEmit` cross-file dans pre-commit** : oui, c'est ~3-5s par commit, mais c'est non-négociable. TS est cross-file et `lint-staged` ne peut pas typer correctement par fichier individuel. Si la perf devient bloquante, on ajoutera `--incremental`.
- **ESLint 9 flat config (`eslint.config.mjs`)** : Next.js 15 supporte officiellement ESLint 9 — utiliser le flat config moderne. Pas de `.eslintrc.json` legacy.
- **`eslint-plugin-jsx-a11y`** dès le bootstrap : le projet vise WCAG AAA. Détecter les violations dès le linter évite des refontes en story 9.3.
- **`prettier-plugin-tailwindcss`** : tri automatique des classes — gain énorme pour la lisibilité des composants.
- **Pas de Turbopack** : `@cloudflare/next-on-pages` (story 1.13) n'est pas compatible Turbopack en build (au 2026-05). Garder Webpack pour build, Turbopack OK en dev.

### Pièges à éviter (LLM mistakes)

- ❌ Ne **PAS** utiliser `npx create-next-app` — utiliser `pnpm create next-app` pour rester cohérent avec pnpm.
- ❌ Ne **PAS** créer un dossier `src/` — le projet utilise la structure `app/` à la racine (cf. CLAUDE.md).
- ❌ Ne **PAS** garder le `app/page.tsx` par défaut Next.js (qui contient le boilerplate Vercel) — le remplacer par le placeholder Paroisse.
- ❌ Ne **PAS** désactiver `strict: true` même temporairement pour gagner du temps. Si un type pose problème, créer un type guard, pas un `any`.
- ❌ Ne **PAS** committer `node_modules` ou `.next`. Vérifier `.gitignore` avant tout commit.
- ❌ Ne **PAS** générer un README générique — lire la section "AC-10" et inclure exactement ces infos.

### Project Structure Notes

La structure définie dans CLAUDE.md utilise **route groups** (`(frontend)`, `(payload)`) : ces parenthèses évitent que le segment apparaisse dans l'URL tout en permettant des layouts différents. C'est le pattern recommandé pour séparer la PWA publique de l'admin Payload.

```
app/
├── layout.tsx                    # Root layout (sera étendu en story 1.10 pour navbar)
├── (frontend)/
│   ├── layout.tsx                # Frontend layout (placeholders pour les onglets)
│   └── page.tsx                  # Home placeholder
├── (payload)/                    # Sera rempli en story 1.3
└── api/                          # Sera rempli en stories ultérieures
```

### References

- [Source: .claude/CLAUDE.md "Stack technique" et "Structure du projet"]
- [Source: .claude/architecture.md "Vue d'ensemble" ADR-01, ADR-03]
- [Source: .claude/PRD.md NFR-01, NFR-02, NFR-07]
- Next.js 15 docs : https://nextjs.org/docs/app
- pnpm engine-strict : https://pnpm.io/npmrc#engine-strict
- ESLint 9 flat config : https://eslint.org/docs/latest/use/configure/configuration-files-new

### Library/Framework Requirements

- `next@15.x` (15.0+ requis pour App Router stable + React 19)
- `react@19`, `react-dom@19`
- `typescript@5.6+`
- `eslint@9.x`, `@typescript-eslint/*@8.x`
- `prettier@3.x`, `prettier-plugin-tailwindcss@0.6+`
- `husky@9.x`, `lint-staged@15.x`
- Node 20+, pnpm 9+

### Testing Requirements

- Cette story ne nécessite **pas** de tests automatisés (l'infra de test est en story 1.15).
- **Validation manuelle** : `pnpm install && pnpm dev` ouvre `localhost:3000` sans erreur, page placeholder visible. `pnpm build` réussit. `git commit` avec un fichier mal formaté est refusé. `git commit` avec un fichier propre passe.

## Dev Agent Record

### Agent Model Used

Claude Opus 4.7 (1M context)

### Debug Log References

### Completion Notes List

### File List
