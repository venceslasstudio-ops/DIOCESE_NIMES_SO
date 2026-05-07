# Story 1.16 : Error boundaries + logging Logtail + pages 404/500/offline stylées

Status: ready-for-dev

## Story

En tant qu'**utilisateur**,
je veux **rencontrer des pages 404, 500 et offline élégantes (conformes à la DA Aura) plutôt qu'un écran blanc ou une erreur Next.js par défaut**,
afin que **même les chemins d'erreur transmettent une impression de qualité et m'orientent vers une action utile**.

En tant que **développeur principal**, je veux **chaque erreur loguée structurée vers Logtail avec contexte (requestId, userId, route, stack trace), captée à plusieurs niveaux (route, segment, app)**, afin de **pouvoir diagnoster sans interroger l'utilisateur**.

## Acceptance Criteria

1. **AC-1** Page **404** (`app/not-found.tsx`) :
   - Server Component, conforme DA Aura
   - Texte FR : "Cette page n'existe pas — peut-être qu'elle a été déplacée."
   - CTA : "Retour à l'accueil" + "Sélectionner une paroisse"
   - Illustration ou pattern WebGL léger inspiré navbar (réutiliser fallback CSS)
   - Sentry log (story 9.1)
2. **AC-2** Page **500** :
   - `app/error.tsx` (segment-level error boundary, Client Component obligatoire)
   - `app/global-error.tsx` (root-level — fallback ultime, peut remplacer `<html>`)
   - Texte FR : "Une erreur est survenue. Notre équipe a été prévenue."
   - Bouton "Réessayer" (calls `reset()` Next.js)
   - Bouton "Retour à l'accueil"
   - **Log automatique** vers Logtail avec stack + requestId + user (si dispo)
3. **AC-3** Page **offline** : `app/offline/page.tsx` (story 1.12 a posé le squelette) — conforme DA Aura, propose contenus offline (Accueil + Prier + sélecteur).
4. **AC-4** **Error boundaries niveau segment** :
   - `app/(frontend)/error.tsx` (frontend uniquement)
   - `app/(payload)/error.tsx` (admin Payload uniquement, message différent)
5. **AC-5** **Logger structured** dans tous les error boundaries :
   - `useEffect` qui log via `lib/logger.ts` au montage (utiliser un wrapper Client `lib/logger/client.ts` qui POST `/api/logs/client-error`)
   - Route `/api/logs/client-error` : reçoit error + métadonnées, log via Logtail
6. **AC-6** **Hook `useReportError`** : helper pour les Client Components pour reporter une erreur custom (ex. fetch failed dans un Client Component) → log + toast user.
7. **AC-7** **Catch global window.onerror + unhandledrejection** :
   - Composant `<GlobalErrorListener />` (Client) monté dans root layout
   - Listeners qui envoient à `/api/logs/client-error`
   - Throttling pour éviter spam (max 5 erreurs/minute par session)
8. **AC-8** **Toast système** : composant `<Toaster />` (sonner ou shadcn-toast) pour afficher messages d'erreur user-friendly. Limité à 3 toasts simultanés. Mode "error", "success", "info".
9. **AC-9** **404 dynamique paroisse** : si l'URL est `/paroisses/[slug]` avec slug invalide → 404 personnalisé "Cette paroisse n'existe pas — voici nos 5 paroisses".
10. **AC-10** **Page maintenance** : si `Settings.enableMaintenance === true` (story 1.5), une middleware Next.js redirige vers `app/maintenance/page.tsx` (sauf `/admin` et `/api/health`).
11. **AC-11** Tests E2E :
    - `tests/e2e/error-pages.spec.ts` : visit `/inexistant` → 404 affichée, visit `/maintenance-test` (avec flag ON) → page maintenance
    - Test que `/api/logs/client-error` reçoit un payload bien formé quand on throw côté client (test fixture)
12. **AC-12** Documentation `docs/runbooks/error-handling.md` : philosophie, niveaux d'error boundary, où ajouter des try/catch, comment lire les logs Logtail.

## Tasks / Subtasks

- [ ] **Task 1 — Pages d'erreur** (AC: #1, #2, #3, #4, #9, #10)
  - [ ] 1.1 `app/not-found.tsx` (root-level)
  - [ ] 1.2 `app/error.tsx` + `app/global-error.tsx`
  - [ ] 1.3 `app/(frontend)/error.tsx`
  - [ ] 1.4 `app/(payload)/error.tsx`
  - [ ] 1.5 `app/offline/page.tsx` (compléter story 1.12)
  - [ ] 1.6 `app/maintenance/page.tsx`
  - [ ] 1.7 Middleware racine : check `Settings.enableMaintenance` (cache 60s) → redirect

- [ ] **Task 2 — Logger client** (AC: #5, #6)
  - [ ] 2.1 Créer `lib/logger/client.ts` (Client) → POST `/api/logs/client-error`
  - [ ] 2.2 Créer `app/api/logs/client-error/route.ts` (rate-limited 30 req/min/IP)
  - [ ] 2.3 Créer hook `useReportError` (Client)

- [ ] **Task 3 — Global error listener** (AC: #7)
  - [ ] 3.1 Composant `<GlobalErrorListener />`
  - [ ] 3.2 Listeners `window.onerror`, `unhandledrejection`
  - [ ] 3.3 Throttle (using `lru-cache` ou simple Map)
  - [ ] 3.4 Monter dans root layout (Client Component)

- [ ] **Task 4 — Toaster** (AC: #8)
  - [ ] 4.1 `pnpm dlx shadcn@latest add sonner` (ou `toast`)
  - [ ] 4.2 Customiser le styling pour DA Aura
  - [ ] 4.3 Hook `useToast` réutilisable

- [ ] **Task 5 — Tests** (AC: #11)
  - [ ] 5.1 `tests/e2e/error-pages.spec.ts`
  - [ ] 5.2 Test integration `/api/logs/client-error`

- [ ] **Task 6 — Doc** (AC: #12)
  - [ ] 6.1 `docs/runbooks/error-handling.md`

## Dev Notes

### Hiérarchie des error boundaries Next.js 15

```
app/global-error.tsx       ← root, peut remplacer <html>
└── app/error.tsx          ← root segment
    ├── app/(frontend)/error.tsx   ← frontend group
    │   └── app/(frontend)/<segment>/error.tsx  (peut être ajouté plus tard)
    └── app/(payload)/error.tsx    ← admin
```

**Règle** : les error boundaries Next.js sont **Client Components obligatoires** (`'use client'`).

### Pattern reset()

```tsx
'use client'
export default function Error({ error, reset }: { error: Error; reset: () => void }) {
  useEffect(() => {
    reportError(error)
  }, [error])
  return (
    <div>
      <h2>Une erreur est survenue</h2>
      <button onClick={reset}>Réessayer</button>
    </div>
  )
}
```

### Maintenance mode

Plutôt que redéployer pour activer la maintenance, on toggle `Settings.enableMaintenance` dans le CMS. Le middleware lit ce flag (cache 60s) et redirige tout vers `/maintenance` sauf `/admin` (pour pouvoir disable) et `/api/health` (pour UptimeRobot).

### Pourquoi sonner (vs shadcn toast)

Sonner est le toast lib la plus moderne, soutenue par Vercel, supporte les promesses, custom render (utile pour la DA Aura). shadcn-ui a maintenant `add sonner` natif.

### Pièges à éviter

- ❌ Ne **PAS** tester `error.tsx` en SSR (il est Client only)
- ❌ Ne **PAS** logger des PII (email, téléphone) dans les erreurs sans masking
- ❌ Ne **PAS** rendre `error.tsx` lourd — c'est l'écran après crash, doit être minimal et robuste
- ❌ Ne **PAS** oublier `app/global-error.tsx` qui doit inclure son propre `<html>` et `<body>`
- ❌ Ne **PAS** spammer Logtail avec `console.error` Next.js → throttle

### Project Structure Notes

```
app/
  not-found.tsx
  error.tsx
  global-error.tsx
  (frontend)/error.tsx
  (payload)/error.tsx
  offline/page.tsx          (compléter story 1.12)
  maintenance/page.tsx
  api/logs/client-error/route.ts

components/
  ui/toaster.tsx            (sonner wrapper)
  global-error-listener.tsx
  error-illustration.tsx    (pattern WebGL léger)

lib/logger/
  client.ts
  index.ts                   (existant story 1.14)

hooks/
  useReportError.ts          (note: hooks/ ici = React hooks, à ne pas confondre avec hooks Payload)

middleware.ts                (étendu, story 1.4 a posé)

docs/runbooks/error-handling.md
```

### Note sur le dossier `hooks/`

Attention : `hooks/` à la racine = **Payload hooks** (cf. CLAUDE.md). Les **React hooks** vont dans `lib/hooks/` ou colocated. Cette story utilise `lib/hooks/useReportError.ts`.

### References

- Next.js error handling : https://nextjs.org/docs/app/building-your-application/routing/error-handling
- sonner : https://sonner.emilkowal.ski/

### Library/Framework Requirements

- `sonner@^1.x` (ou shadcn add sonner)
- `lru-cache@^11` (pour throttle)

### Testing Requirements

- Tests E2E dans Task 5

## Dev Agent Record

### Agent Model Used
### Debug Log References
### Completion Notes List
### File List
