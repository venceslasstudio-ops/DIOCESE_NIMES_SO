# Architecture de la page d'accueil (`/`)

## Composition

La page `/` est un **Server Component** dynamique (`export const dynamic = 'force-dynamic'`).
Elle orchestre 5 sources de données en parallèle via `Promise.all`, puis rend une structure JSX canonique immuable.

### Ordre vertical (AC-1)

1. **Hero compact** (`HomeHero`) — titre paroisse + sélecteur (via layout `ParishProvider`) + prochain horaire (slot story 7.2).
2. **Strip "Aujourd'hui"** (`TodayLiturgicalStrip`) — intention + saint + lectures.
3. **Feed mixte** (`HomeFeed`) — annonces + événements + homélies.
4. **Bloc Vie de la paroisse** (`VieParoisseSectionGuarded`) — conditionnel (consentement + non vide).
5. **Cards d'entrée** (`HomeEntryCard` × 3) — Prier / Communauté / Démarches.
6. **Footer** (`SiteFooter`).

### Contrats d'orchestration

| Composant                   | Type   | Props clés                             | Source de données                                       |
| --------------------------- | ------ | -------------------------------------- | ------------------------------------------------------- |
| `HomeHero`                  | Server | `paroisse`, `user`                     | `getAllParoisses()`                                     |
| `TodayLiturgicalStrip`      | Server | —                                      | `getIntentionDuJour()`, AELF API                        |
| `HomeFeed`                  | Client | `initialItems`, `paroisseSlug`, `type` | `getHomeFeed()` (SSR init), `loadMoreHomeFeed` (action) |
| `VieParoisseSectionGuarded` | Server | `user`, `paroisseSlug`                 | `getRecentVieParoisse()`                                |
| `HomeEntryCard`             | Client | `title`, `href`, `accentColor`, `icon` | — (statique)                                            |

## Séquence du fetch parallèle

```mermaid
sequenceDiagram
    participant Page as page.tsx
    participant Auth as getCurrentUser
    participant Paroisses as getAllParoisses
    participant Settings as getSetting
    participant Branding as getBranding
    participant Feed as getHomeFeed
    participant Intention as getIntentionDuJour

    Page->>Auth: cache() — Supabase + Payload
    Page->>Paroisses: unstable_cache — tag 'paroisses'
    Page->>Settings: unstable_cache — tag 'settings'
    Page->>Branding: unstable_cache — tag 'branding'
    Auth-->>Page: Utilisateur | null
    Paroisses-->>Page: Paroisse[]
    Settings-->>Page: Setting
    Branding-->>Page: Branding

    Page->>Feed: paroisseSlug + type
    Page->>Intention: —
    Feed->>DB: SELECT annonces + événements + homélies (3× parallel)
    Intention->>DB: SELECT intentions-priere (random)
    Feed-->>Page: HomeFeedResult
    Intention-->>Page: Intention | null
```

## Règle d'intercalage du feed mixte

Le feed combine 3 collections en **une seule liste chronologique inverse** :

- **Annonces** : `publishedAt` décroissant, `statut = 'published'`.
- **Événements** : `dateDebut` croissante (car on filtre "à venir"), `statut = 'published'`, fenêtre `now → now+14j`.
- **Homélies** : `date` décroissant, fenêtre `now-30j → now`.

### Clé de tri unifiée

Chaque item est mappé à un `sortDate` (ISO string) :

| Type      | `sortDate`                           | Exemple                |
| --------- | ------------------------------------ | ---------------------- |
| Annonce   | `publishedAt` (fallback `createdAt`) | `2024-06-15T10:00:00Z` |
| Événement | `dateDebut`                          | `2024-06-16T18:00:00Z` |
| Homélie   | `date`                               | `2024-06-14T08:00:00Z` |

Le tri global est : `sortDate` DESC, puis `id` DESC (tie-break).

### Pagination cursor

Le cursor est un objet `{ date: ISO, id: number }` encodé en base64url.
Pour la page suivante, on filtre en mémoire :
`sortDate < cursor.date OR (sortDate == cursor.date AND id < cursor.id)`.

## Politique de cache

### Tags Next.js

| Source              | Tag                   | Invalidation déclenchée par   |
| ------------------- | --------------------- | ----------------------------- |
| `getAllParoisses()` | `paroisses`           | afterChange Paroisses         |
| `getSetting()`      | `settings`            | afterChange Settings          |
| `getBranding()`     | `branding`            | afterChange Branding          |
| Feed annonces       | `annonces:published`  | afterChange publish Annonce   |
| Feed événements     | `evenements:upcoming` | afterChange publish Événement |
| Feed homélies       | `homelies:recent`     | afterChange create Homélie    |

> **TODO** : les hooks Payload existants ne revalident pas encore ces tags.
> Ajouter `revalidateTag(...)` dans les hooks correspondants ou documenter dans `2-A`.

### Invalidation granulaire

- `revalidateTag('annonces:published')` → toutes les pages home avec feed annonces sont rafraîchies.
- `revalidateTag('paroisses')` → toutes les pages home (car le hero dépend du nom/couleur paroisse).

## Politique des bandeaux dismissibles

| Bandeau                  | Stockage                                | Durée     | SSR-aware                     |
| ------------------------ | --------------------------------------- | --------- | ----------------------------- |
| Notif (`NotifBanner`)    | Cookie `home_notif_banner_dismissed_at` | 6 h       | Oui — lu côté client au mount |
| Signin (`SigninBanner`)  | Cookie `home_signin_dismissed_at`       | 7 j       | Oui — lu côté client au mount |
| Welcome (`WelcomeToast`) | `localStorage.welcomeShown=<userId>`    | Permanent | Non — client only             |

Les cookies sont httpOnly=false (accessible JS) car ils ne contiennent pas de données sensibles.
