# Runbook — Gestion des erreurs

## Philosophie

L'erreur est inévitable. L'objectif est :

1. **Capturer** — toute erreur doit atteindre Logtail avec contexte suffisant.
2. **Isoler** — l'erreur ne doit pas s'étendre au-delà du segment fautif.
3. **Récupérer** — l'utilisateur doit pouvoir "Réessayer" sans rechargement complet.
4. **Orienter** — chaque page d'erreur propose une action utile (accueil, paroisse…).

## Niveaux d'error boundary

```
app/global-error.tsx         ← Root absolu (remplace <html>) — crash critique
├── app/error.tsx            ← Root segment — erreur dans les routes racines
├── app/(frontend)/error.tsx ← Frontend group — erreurs des pages utilisateurs
│   └── app/(frontend)/<segment>/error.tsx  (peut être ajouté par segment)
└── app/(payload)/error.tsx  ← Admin Payload — message différent pour les éditeurs
```

**Règle clé** : les error boundaries Next.js sont **Client Components** (`'use client'`). Ils ne peuvent pas être des Server Components.

## Où ajouter des try/catch

- **Route Handlers** (`app/api/**/route.ts`) : entourer la logique métier, retourner une réponse d'erreur typée avec status 4xx/5xx.
- **Server Actions** : try/catch + log via `getLogger()` de `lib/logger.ts`.
- **Client Components avec fetch** : utiliser `useReportError()` pour logger + toast.
- **NE PAS** ajouter de try/catch dans les Server Components qui lisent la DB — laisser l'error boundary gérer.

## Comment lire les logs Logtail

Chaque erreur contient :

- `requestId` — corrèle middleware → API → error boundary
- `boundary` — où l'erreur a été capturée (`frontend`, `global`, `root-segment`, `payload-admin`, `window.onerror`, `unhandledrejection`)
- `route` — URL de la page
- `userId` — si l'utilisateur est connecté
- `stack` — stack trace complète

**Filtres utiles dans Logtail :**

```
level:error boundary:frontend        # Erreurs pages utilisateur
level:error boundary:global          # Crash critiques
boundary:window.onerror              # Erreurs JS non capturées
boundary:unhandledrejection          # Promises rejetées
```

## Pages d'erreur

| Route                        | Fichier                                         | Usage                    |
| ---------------------------- | ----------------------------------------------- | ------------------------ |
| `*` (404)                    | `app/not-found.tsx`                             | Page introuvable         |
| `*` (erreur JS)              | `app/(frontend)/error.tsx`                      | Erreur segment frontend  |
| `/admin/*` (erreur)          | `app/(payload)/error.tsx`                       | Erreur admin Payload     |
| `/maintenance`               | `app/maintenance/page.tsx`                      | Mode maintenance CMS     |
| `/offline`                   | `app/offline/page.tsx`                          | Hors ligne (SW fallback) |
| `/paroisses/[slug]` invalide | `app/(frontend)/paroisses/[slug]/not-found.tsx` | Paroisse inexistante     |

## Mode maintenance

Activer via **CMS Payload → Réglages globaux → Activer le mode maintenance**.

- Le middleware relit le flag toutes les ~60s (cache per-isolate).
- Les routes `/admin`, `/api/health`, `/api/maintenance-status`, `/api/globals/` et `/maintenance` sont **exclues de la vérification maintenance** (bypassed) — elles restent accessibles même en mode maintenance.
- Désactiver en décochant le flag dans l'admin (accessible car `/admin` est exclu).

## Logger client (`lib/logger/client.ts`)

Pour logger une erreur depuis un Client Component :

```typescript
import { logClientError } from '@/lib/logger/client'

// Dans un useEffect ou catch
logClientError(error, { boundary: 'mon-composant', extra: { context: 'foo' } })
```

Pour logger + afficher un toast en une ligne :

```typescript
import { useReportError } from '@/lib/hooks/useReportError'

function MyComponent() {
  const reportError = useReportError()

  async function handleSubmit() {
    try {
      await riskyAction()
    } catch (err) {
      reportError(err, { userMessage: "Impossible d'enregistrer." })
    }
  }
}
```

## Throttle global (GlobalErrorListener)

Le composant `<GlobalErrorListener />` capture `window.onerror` et `unhandledrejection`. Il est **throttlé à 5 erreurs par minute** par session pour éviter le spam Logtail. Les erreurs au-delà du quota sont silencieusement ignorées côté client, mais la première erreur d'un burst est toujours capturée.

## Endpoint `/api/logs/client-error`

Rate-limited à **30 req/min/IP**. Répond :

- `200 { ok: true }` — erreur loguée
- `400` — payload invalide
- `429` — rate limit dépassé
