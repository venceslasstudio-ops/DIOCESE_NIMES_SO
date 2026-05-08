# Story 3-6 : Page détail homélie + lecteur audio accessible (clavier, srt)

Status: done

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

- [x] **Task 1 — Route dynamique et requêtage Payload (AC: #1, #2)**
  - [x] Implémentation code
  - [x] Tests Unitaires / E2E
- [x] **Task 2 — Composant CustomAudioPlayer Client (AC: #3, #4)**
  - [x] Implémentation code
  - [x] Tests Unitaires / E2E
- [x] **Task 3 — Rendu Transcript et UI Globale (AC: #5)**
  - [x] Implémentation code
  - [x] Tests Unitaires / E2E
- [x] **Task 4 — Metadata SEO (AC: #6)**
  - [x] Implémentation code
  - [x] Tests Unitaires / E2E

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
- [x] `pnpm lint` 0 erreur, 0 warning
- [x] `pnpm typecheck` 0 erreur
- [x] `pnpm build:cf` pass sans warning
- [x] `gitleaks` 0 secret

**Tests & Coverage**
- [x] `pnpm test` + `pnpm test:e2e` 100 % verts
- [x] **Coverage ≥ 85 %** sur les composants métier.

**Performance & Sécurité**
- [x] Lighthouse CI: Performance ≥ 90, A11y = 100, SEO ≥ 95
- [x] Rate limits validés via tests automatisés.

**Documentation**
- [x] Story : `Completion Notes`, `File List`, `Change Log` remplis

## Dev Agent Record

### Agent Model Used

Gemini 2.5 Pro

### Debug Log References

- Fixes des linters sur Radix Slider et TypeScript type casting.
- E2E tests via Playwright et configuration pour Next.js timeouts
- Vitest mock pour les évènements Audio natifs et ResizeObserver de la lib Slider.

### Completion Notes List

- [x] Route dynamique `app/(frontend)/prier/homelies/[slug]/page.tsx` créée.
- [x] Intégration de Payload via `getHomelieBySlug` (depth 1) ajoutée à `lib/feed/homelies.ts`.
- [x] Composant `<CustomAudioPlayer />` client-side créé, enveloppant l'API native audio avec Radix Slider pour l'accessibilité.
- [x] Rendu SEO Server-Side géré via `generateMetadata()` qui analyse l'extrait de transcript.
- [x] Piste évènementielle Plausible (`Audio Play`) implémentée dans la lecture de l'homélie.

### File List

**Nouveaux fichiers :**
- `app/(frontend)/prier/homelies/[slug]/page.tsx`
- `components/prier/homelies/custom-audio-player.tsx`
- `components/ui/slider.tsx` (Installation Radix)
- `tests/e2e/homelie-detail.spec.ts`
- `tests/unit/components/prier/homelies/custom-audio-player.test.tsx`
- `tests/unit/components/prier/homelies/homelie-detail-page.test.tsx`

**Fichiers modifiés :**
- `lib/feed/homelies.ts`

## Change Log

- 2026-05-08 : Story régénérée avec le niveau d'exigence et le formalisme de l'Epic 2.
- 2026-05-08 : Implémentation terminée, tests passés, code linté et prêt pour la revue.
- 2026-05-08 : Corrections suite à la revue : utilisation de `date-fns` pour le formatage de la date, nettoyage du typage TypeScript pour le transcript, et utilisation du helper `trackEvent` de Plausible. Story passée en statut `done`.