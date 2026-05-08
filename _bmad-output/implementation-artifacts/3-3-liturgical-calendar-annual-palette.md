# Story 3-3 : Calendrier liturgique annuel (palette Aura adaptée)

Status: ready-for-dev

## Story

En tant que paroissien, je veux visualiser l'année liturgique en cours avec les temps forts (Avent, Carême, etc.), afin de me repérer dans le temps de l'Eglise.

## Acceptance Criteria

- **AC-1** Créer un composant RSC `<CalendrierLiturgique />` dans `components/prier/calendrier-liturgique.tsx`.
- **AC-2** Utiliser une librairie comme `date-fns` et un algorithme local pour déterminer le temps actuel (Avent, Noël, Ordinaire, Carême, Pâques).
- **AC-3** Afficher une barre de progression ou une roue (SVG/Tailwind) représentant l'année complète avec un marqueur 'Aujourd\'hui'.
- **AC-4** Appliquer la palette 'Aura' adaptée au projet (violet doux, vert pastel, etc.).
- **AC-5** Intégrer ce composant en haut de `/prier` de manière discrète mais informative.
- **AC-6** Accessible au clavier et lecteur d'écran (`aria-label='Calendrier liturgique: Temps du Carême'`).

## Tasks / Subtasks

- [ ] **Task 1 — Algorithme de calcul du temps liturgique (AC: #2)**
  - [ ] Implémentation code
  - [ ] Tests Unitaires / E2E
- [ ] **Task 2 — Composant visuel CalendrierLiturgique (AC: #1, #3)**
  - [ ] Implémentation code
  - [ ] Tests Unitaires / E2E
- [ ] **Task 3 — Intégration palette Aura et Accessibilité (AC: #4, #6)**
  - [ ] Implémentation code
  - [ ] Tests Unitaires / E2E
- [ ] **Task 4 — Intégration dans la page prier (AC: #5)**
  - [ ] Implémentation code
  - [ ] Tests Unitaires / E2E

## Dev Notes

### Calcul des dates
Préférer un script statique léger ou `date-fns` plutôt que l'appel à une API externe pour éviter la latence visuelle.
### Pièges à éviter
- ❌ Ne **PAS** utiliser un composant Client si on peut calculer les dates côté Server.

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

- Aucune entrée utilisateur requise, composant statique/RSC sécurisé par design.

## Performance Budget

- Zéro re-render client. CSS pur ou SVG généré server-side pour la roue.

## Observability Requirements

- Aucun log spécifique requis pour ce composant.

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
