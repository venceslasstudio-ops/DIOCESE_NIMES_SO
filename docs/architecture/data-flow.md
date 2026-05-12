# Data Flow — Requête typique

Flow d'une requête utilisateur depuis le navigateur jusqu'à la base de données.

## Requête de page frontend (SSR)

```mermaid
sequenceDiagram
    participant U as Navigateur
    participant CF as Cloudflare CDN
    participant W as Cloudflare Worker<br/>(Next.js edge)
    participant SC as Server Component<br/>(App Router)
    participant P as Payload CMS
    participant DB as Supabase PostgreSQL

    U->>CF: GET /communaute/calendrier
    CF->>CF: Hit CDN cache ?
    alt Cache hit
        CF-->>U: HTML statique (< 50ms)
    else Cache miss
        CF->>W: Forward request
        W->>SC: Render Server Component
        SC->>P: getPayload().find('evenements', {...})
        P->>DB: SELECT * FROM evenements WHERE ...
        DB-->>P: Rows
        P-->>SC: Typed collection result
        SC-->>W: HTML + RSC payload
        W-->>CF: Response (s-maxage=60, swr=600)
        CF-->>U: HTML rendu (< 200ms)
    end
```

## Requête d'authentification (Magic Link)

```mermaid
sequenceDiagram
    participant U as Utilisateur
    participant App as App Next.js
    participant SA as Supabase Auth
    participant Email as Resend (email)
    participant CB as /auth/callback
    participant Sync as /api/auth/sync
    participant P as Payload CMS

    U->>App: POST /connexion (email)
    App->>SA: signInWithOtp(email)
    SA->>Email: Envoyer magic link
    Email-->>U: Email avec lien
    U->>CB: GET /auth/callback?code=xxx
    CB->>SA: exchangeCodeForSession(code)
    SA-->>CB: Session + user JWT
    CB->>Sync: POST /api/auth/sync
    Sync->>SA: getUser() → Supabase user
    Sync->>P: find/create Payload user (supabase_uid)
    P-->>Sync: Payload user
    Sync-->>CB: { payloadUserId }
    CB-->>U: Redirect → / (cookie httpOnly)
```

## Requête API publique (AELF)

```mermaid
sequenceDiagram
    participant U as Navigateur
    participant API as /api/aelf/lectures
    participant Cache as Cache DB (24h)
    participant AELF as AELF.org

    U->>API: GET /api/aelf/lectures?date=2026-05-08
    API->>Cache: Entrée en cache pour cette date ?
    alt Cache hit (< 24h)
        Cache-->>API: Lectures cachées
        API-->>U: JSON (< 10ms)
    else Cache miss
        API->>AELF: GET https://api.aelf.org/v1/offices/lectures/...
        AELF-->>API: JSON lectures
        API->>Cache: Stocker pour 24h
        API-->>U: JSON (< 500ms)
    end
```

## Upload de média (Payload → Supabase Storage)

```mermaid
sequenceDiagram
    participant Admin as Admin Payload
    participant P as Payload CMS
    participant S3 as Supabase Storage<br/>(S3 compatible)
    participant DB as Supabase PostgreSQL

    Admin->>P: Upload image (POST /admin/medias)
    P->>P: Validation (type, taille, quota)
    P->>S3: PUT /storage/v1/s3/medias/[uuid].[ext]
    S3-->>P: URL publique
    P->>DB: INSERT INTO medias (url, filename, ...)
    DB-->>P: Media record
    P-->>Admin: Média créé — URL disponible
```

## Home page sources (story 7.1)

La page `/` est un **Server Component** dynamique qui orchestre 5 sources en parallèle.

```mermaid
sequenceDiagram
    participant U as Navigateur
    participant W as Cloudflare Worker
    participant Page as app/(frontend)/page.tsx
    participant Auth as getCurrentUser
    participant Paroisses as getAllParoisses
    participant Settings as getSetting
    participant Branding as getBranding
    participant Feed as getHomeFeed
    participant Intention as getIntentionDuJour
    participant DB as Supabase PostgreSQL

    U->>W: GET /?paroisse=bethleem
    W->>Page: Render (force-dynamic)
    Page->>Auth: Supabase session + Payload utilisateur
    Page->>Paroisses: unstable_cache tag 'paroisses'
    Page->>Settings: unstable_cache tag 'settings'
    Page->>Branding: unstable_cache tag 'branding'
    Auth-->>Page: user | null
    Paroisses-->>Page: Paroisse[]
    Settings-->>Page: defaultParish
    Branding-->>Page: appName, ogDefaultImageUrl

    Page->>Feed: paroisseSlug + type
    Page->>Intention: —
    Feed->>DB: 3× SELECT (annonces, événements, homélies)
    Intention->>DB: SELECT intentions-priere (random approved)
    Feed-->>Page: 12 items merged + cursor
    Intention-->>Page: Intention du jour

    Page-->>W: HTML + RSC payload
    W-->>U: Response
```

**Cache & invalidation** :

- `getAllParoisses()` : tag `paroisses` — invalidé par `afterChange` Paroisses.
- `getSetting()` / `getBranding()` : tags `settings` / `branding` — invalidés par leurs hooks respectifs.
- Feed : sous-requêtes cachées avec tags `annonces:published`, `evenements:upcoming`, `homelies:recent`.
- Intention : pas de cache global (déjà géré par story 3.9).

**Politique de dégradation** : si une source échoue, `logger.warn('home.fetch_fail')` + fallback `null` ou `[]`. La page rend toujours.
