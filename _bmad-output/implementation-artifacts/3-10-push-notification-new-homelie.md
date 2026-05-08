# Story 3-10 : Notification push automatique sur nouvelle homélie

Status: ready-for-dev

## Story

En tant qu'abonné aux notifications, je veux être alerté lorsqu'une nouvelle homélie est publiée sur le site.

## Acceptance Criteria

- **AC-1** Créer le fichier hook `hooks/notifyHomeliePublished.ts`.
- **AC-2** Ajouter ce hook en `afterChange` sur la collection `Homelies`.
- **AC-3** Vérification d'état : Déclencher uniquement si l'homélie vient d'être insérée (operation = create).
- **AC-4** Dans le hook, appeler le stub `enqueueNotification` (issu de Story 2.12) avec le payload typé : `{ type: 'homelie', title: 'Nouvelle homélie', body: 'L\'homélie est disponible.', url: '/prier/homelies/' + doc.slug, targetParoisses: [doc.paroisse.slug] }`.
- **AC-5** Exécuter l'appel en pattern fire-and-forget (`void`) avec catch error.
- **AC-6** Test d'intégration : mock Payload CMS, insérer une homélie, vérifier que le logger stub ou la queue reçoit bien le payload exact.

## Tasks / Subtasks

- [ ] **Task 1 — Création du hook notifyHomeliePublished (AC: #1, #3)**
  - [ ] Implémentation code
  - [ ] Tests Unitaires / E2E
- [ ] **Task 2 — Branchement au stub de Story 2.12 (AC: #4, #5)**
  - [ ] Implémentation code
  - [ ] Tests Unitaires / E2E
- [ ] **Task 3 — Enregistrement du hook sur la collection (AC: #2)**
  - [ ] Implémentation code
  - [ ] Tests Unitaires / E2E
- [ ] **Task 4 — Tests (AC: #6)**
  - [ ] Implémentation code
  - [ ] Tests Unitaires / E2E

## Dev Notes

### Pattern Notifications
Se calquer à 100% sur le fonctionnement de `hooks/notifyVieParoissePublished.ts` développé en Story 2.12.
### Pièges à éviter
- ❌ Ne **PAS** utiliser `await` sur la fonction de notification pour ne pas ralentir ou bloquer le CMS.
- ❌ Ne **PAS** oublier d'importer le bon `enqueueNotification` stub de Epic 5.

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

- Aucun payload sensible envoyé dans la notification.

## Performance Budget

- Impact < 5ms sur l'enregistrement Payload.

## Observability Requirements

- Log structuré : `[STUB] notifyHomeliePublished - hook déclenché`.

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
