# CONTRIBUTING.md — Guide de contribution

## Proposer une feature

1. Ouvrir une **issue GitHub** avec le label `enhancement`
2. Décrire le besoin métier (pas seulement technique), l'impact sur les paroisses
3. Attendre la discussion et la validation par Samy avant de coder
4. Si validée, la feature entre dans le backlog BMad et sera transformée en story

## Corriger un bug

1. Ouvrir une issue avec le label `bug`, reproduire le bug en une phrase
2. Pour les bugs critiques (prod down, données perdues) : contacter Samy directement
3. Fork → branche → PR selon les conventions ci-dessous

---

## Convention de branches

```
feat/<story-id>-<title-kebab>      # Feature liée à une story
fix/<id>-<description-kebab>       # Correction de bug
chore/<description>                # Maintenance, dépendances, config
docs/<description>                 # Documentation uniquement
```

**Exemples :**

```
feat/1-19-documentation-readme
fix/login-redirect-loop
chore/upgrade-payload-3-1
docs/update-env-variables
```

---

## Convention de commits (Conventional Commits)

Format : `type(scope): description courte`

| Type       | Usage                                       |
| ---------- | ------------------------------------------- |
| `feat`     | Nouvelle fonctionnalité                     |
| `fix`      | Correction de bug                           |
| `chore`    | Tâche de maintenance (deps, config)         |
| `docs`     | Documentation uniquement                    |
| `test`     | Ajout ou modification de tests              |
| `refactor` | Refactoring sans changement de comportement |
| `perf`     | Amélioration de performance                 |
| `ci`       | Modifications CI/CD                         |

**Scopes courants :** `auth`, `navbar`, `collections`, `payload`, `pwa`, `tests`, `deps`

**Exemples :**

```
feat(auth): add Google OAuth callback handler
fix(navbar): prevent WebGL shader reinit on navigation
chore(deps): upgrade @payloadcms/next to 3.1.0
docs(env): add Meilisearch variables section
test(auth): add integration tests for magic link flow
```

**Messages en français acceptés** pour les commits de feature :

```
feat(auth): ajouter le flux de connexion magic link
```

---

## Process de review

1. Ouvrir la PR en mode **Draft** pendant le développement
2. Passer en **Ready for review** quand toutes les checks passent
3. **1 approval requis** (Samy ou contributeur désigné)
4. Les checks CI doivent être verts :
   - Lint (ESLint + Prettier check)
   - TypeCheck
   - Tests unitaires
   - Tests E2E (smoke)
5. Merge : **Squash and merge** (un commit propre par PR dans l'historique)

---

## Code style

- **ESLint + Prettier** — configurés dans `.eslintrc.json` et `.prettierrc`
- Formatage automatique : `pnpm format`
- Lint auto-fix : `pnpm lint:fix`
- Husky pre-commit hook valide lint + typecheck avant chaque commit

Ne pas désactiver les règles ESLint sans justification dans le PR.
Si une règle pose problème, en discuter plutôt que de la contourner.

---

## Tests obligatoires

Toute PR qui ajoute du code **doit** inclure des tests :

| Type de code              | Type de test requis                           |
| ------------------------- | --------------------------------------------- |
| Fonction dans `lib/`      | Test unitaire Vitest                          |
| Composant React           | Test unitaire (si logique) ou skip si UI pure |
| API Route                 | Test d'intégration                            |
| Flux utilisateur critique | Test E2E Playwright                           |

Seuils de couverture CI : **70% branches, 90% fonctions** sur `lib/` et `components/`.
La PR ne peut pas passer si la couverture descend en dessous des seuils.

---

## Checklist avant de passer en Ready for Review

```
[ ] pnpm lint        → 0 erreur
[ ] pnpm typecheck   → 0 erreur
[ ] pnpm test        → tous les tests passent
[ ] pnpm test:e2e    → smoke E2E passe
[ ] Pas de console.log oubliés
[ ] Pas de TODO non résolus dans le code committé
[ ] ENV.md mis à jour si nouvelle variable d'environnement
[ ] CHANGELOG.md mis à jour si changement visible
```

---

## Ce qu'on ne merge pas

- Code avec `any` TypeScript non justifié
- `process.env.*` direct (passer par `getEnv()` de `lib/env.ts`)
- Logique métier dans les composants React (extraire dans `lib/`)
- Fetch côté client pour du contenu public (utiliser SSR)
- CSS custom quand Tailwind suffit
- Dépendances ajoutées sans discussion préalable
