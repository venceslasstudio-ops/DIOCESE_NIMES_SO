# Story 3-9 : Bloc "Intention du jour" sur accueil + rotation aléatoire

Status: ready-for-dev

## Story

En tant que visiteur de l'accueil, je veux voir une intention de prière mise en avant pour inviter à la communion de prière.

## Acceptance Criteria

- **AC-1** Créer un composant RSC `<IntentionDuJour />` dans `components/prier/intention-du-jour.tsx`.
- **AC-2** Requête Payload : trouver 1 intention `approved` aléatoire parmi les 30 derniers jours.
- **AC-3** S'il n'y a pas d'intention récente, utiliser une intention de prière générique ('Prions pour notre communauté...').
- **AC-4** Mettre en cache (via `next/cache` ISR) ce résultat pendant 24h. La requête aléatoire ne doit pas être exécutée à chaque rendu page.
- **AC-5** Design 'Liquid Glass' card intégrée à la homepage, avec bouton 'Déposer une intention' (lien vers `/prier/intentions`).
- **AC-6** L'ajouter dans `app/(frontend)/page.tsx`.

## Tasks / Subtasks

- [ ] **Task 1 — Requête Payload aléatoire (AC: #2, #3)**
  - [ ] Implémentation code
  - [ ] Tests Unitaires / E2E
- [ ] **Task 2 — Composant RSC IntentionDuJour avec cache (AC: #1, #4)**
  - [ ] Implémentation code
  - [ ] Tests Unitaires / E2E
- [ ] **Task 3 — Styling Liquid Glass et intégration Homepage (AC: #5, #6)**
  - [ ] Implémentation code
  - [ ] Tests Unitaires / E2E

## Dev Notes

### Randomisation performante
Payload CMS n'a pas d'API '.random()' native simple. Il faut faire un fetch des ID récents et choisir en JS, le tout wrappé dans un Next.js `unstable_cache` ou fetch caché 24h.
### Pièges à éviter
- ❌ Ne **PAS** ralentir la homepage avec une requête lourde. Le cache est obligatoire.

### Project Structure Notes

```
app/
  (frontend)/
    prier/
      page.tsx
      intentions/page.tsx
      homelies/page.tsx
      homelies/[slug]/page.tsx
  actions/
    soumettreIntention.ts
components/prier/
  ...
collections/
  ...
hooks/
  ...
tests/
  ...
```

### References

- [Source: .claude/PRD.md]
- [Source: .claude/architecture.md]
- [Source: _bmad-output/planning-artifacts/epics.md]

### Library/Framework Requirements

- `next/image`, `next/cache`
- `date-fns` / `date-fns/locale/fr`
- `zod` et `react-hook-form`
- `lucide-react` pour iconographie.

### Testing Requirements

- E2E (`playwright`) : parcours critique.
- Unit (`vitest`) : validation métier et assertions mocks.

## Security Requirements

- Affichage strict d'intentions `approved`.

## Performance Budget

- TTFB de la homepage impacté par 0ms grâce à l'ISR/cache.

## Observability Requirements

- Aucun event Plausible spécifique requis pour la vue (inclus dans Home View).

## Quality Gates (Definition of Done)

La story est DONE uniquement quand TOUS les critères ci-dessous passent simultanément :

**Code & Build**
- [ ] `pnpm lint` 0 erreur, 0 warning
- [ ] `pnpm typecheck` 0 erreur
- [ ] `pnpm build:cf` pass sans warning
- [ ] `gitleaks` 0 secret

**Tests & Coverage**
- [ ] `pnpm test` + `pnpm test:e2e` 100 % verts
- [ ] **Coverage ≥ 85 %** sur les composants métier.

**Performance & Sécurité**
- [ ] Lighthouse CI: Performance ≥ 90, A11y = 100, SEO ≥ 95
- [ ] Rate limits validés via tests automatisés.

**Documentation**
- [ ] Story : `Completion Notes`, `File List`, `Change Log` remplis

## Dev Agent Record

### Agent Model Used

[À remplir par l'agent dev]

### Debug Log References

[À remplir par l'agent dev]

### Completion Notes List

- [ ] [À remplir par l'agent dev]

### File List

**Nouveaux fichiers :**
- [À remplir par l'agent dev]

**Fichiers modifiés :**
- [À remplir par l'agent dev]

## Change Log

- 2026-05-08 : Story régénérée avec le niveau d'exigence et le formalisme de l'Epic 2.
