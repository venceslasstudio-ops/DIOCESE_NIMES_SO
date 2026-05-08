# Story 3-6 : Page détail homélie + lecteur audio accessible (clavier, srt)

Status: ready-for-dev

## Story

En tant que paroissien, je veux écouter une homélie via un lecteur audio moderne et accessible tout en pouvant lire le texte associé.

## Acceptance Criteria

- **AC-1** Créer la route `app/(frontend)/prier/homelies/[slug]/page.tsx`.
- **AC-2** Requêter l'homélie via `payload.find`. Si non trouvée -> `notFound()`.
- **AC-3** Créer `<CustomAudioPlayer src={url} />` (Client Component) wrapant la balise HTML `<audio>`. UI custom (boutons Play/Pause Lucide, progress bar radix-ui Slider, volume).
- **AC-4** Accessibilité AAA pour le player : focus clavier complet, Aria-labels ('Lecture', 'Pause', 'Barre de progression'), contrôle avec barre espace.
- **AC-5** Afficher élégamment le Transcript en utilisant le composant de rendu Lexical RichText existant.
- **AC-6** Metadata SEO dynamiques (OG Image, description avec début du transcript, titre 'Homélie du {date} - {pretre}').

## Tasks / Subtasks

- [ ] **Task 1 — Route dynamique et requêtage Payload (AC: #1, #2)**
  - [ ] Implémentation code
  - [ ] Tests Unitaires / E2E
- [ ] **Task 2 — Composant CustomAudioPlayer Client (AC: #3, #4)**
  - [ ] Implémentation code
  - [ ] Tests Unitaires / E2E
- [ ] **Task 3 — Rendu Transcript et UI Globale (AC: #5)**
  - [ ] Implémentation code
  - [ ] Tests Unitaires / E2E
- [ ] **Task 4 — Metadata SEO (AC: #6)**
  - [ ] Implémentation code
  - [ ] Tests Unitaires / E2E

## Dev Notes

### Player Audio
Ne pas utiliser le lecteur natif du navigateur car il est incohérent visuellement et parfois inaccessible. Créer un wrapper propre.
### Pièges à éviter
- ❌ Ne **PAS** mettre l'audio en autoplay.
- ❌ Ne **PAS** bloquer le fil principal de React. Mettre le chargement du lecteur en `loading="lazy"` ou `next/dynamic` si besoin.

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

- Vérifier que les URL audio proviennent bien du bucket Supabase autorisé (CSP).

## Performance Budget

- LCP < 1s. INP < 50ms sur le clic 'Play'.

## Observability Requirements

- Plausible event: `Audio Play` (prop: `homelieSlug`).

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
