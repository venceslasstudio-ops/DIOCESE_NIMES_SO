# Architecture — Vue d'ensemble

Webapp communautaire PWA pour les 5 paroisses de l'ensemble Nîmes Sud-Ouest.
Application monolithique Next.js 15 avec Payload CMS embarqué, déployée sur Cloudflare Pages.

## Diagramme d'ensemble

```
┌─────────────────────────────────────────────────────────────────┐
│                       Cloudflare Pages                          │
│              (CDN mondial, Workers edge, gratuit)               │
│                                                                 │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │                   Next.js 15 App Router                   │  │
│  │                                                           │  │
│  │  ┌──────────────────┐    ┌───────────────────────────┐   │  │
│  │  │  (frontend)/      │    │  (payload)/admin          │   │  │
│  │  │                   │    │                           │   │  │
│  │  │  5 onglets PWA    │    │  CMS Payload v3           │   │  │
│  │  │  Liquid Glass     │    │  Collections + Lexical    │   │  │
│  │  │  Service Worker   │    │  Access Control           │   │  │
│  │  └────────┬──────────┘    └──────────────┬────────────┘   │  │
│  │           │                              │                │  │
│  │           └──────────────┬───────────────┘                │  │
│  │                          │                                │  │
│  │                 ┌────────▼────────┐                       │  │
│  │                 │   API Routes    │                       │  │
│  │                 │  /api/aelf      │                       │  │
│  │                 │  /api/auth      │                       │  │
│  │                 │  /api/logs      │                       │  │
│  │                 │  /api/onboarding│                       │  │
│  │                 └────────┬────────┘                       │  │
│  └──────────────────────────┼────────────────────────────────┘  │
└─────────────────────────────┼───────────────────────────────────┘
                              │
             ┌────────────────┼─────────────────┐
             │                │                 │
    ┌────────▼───────┐  ┌─────▼────┐  ┌────────▼────────┐
    │   Supabase      │  │  AELF    │  │   WordPress     │
    │   PostgreSQL    │  │  API     │  │   Diocèse       │
    │   Auth          │  │  (AELF   │  │   nimes-        │
    │   Storage S3    │  │  .org)   │  │   catholique.fr │
    │   Realtime      │  └──────────┘  └─────────────────┘
    └─────────────────┘
```

## Composants principaux

### Frontend (app/(frontend)/)

5 onglets de navigation (tab bar mobile) :

- **Accueil** — sélecteur de paroisse, feed d'annonces mixte
- **Prier** — lectures du jour AELF, homélies, intentions de prière
- **Communauté** — calendrier filtrable, groupes, bénévolat, annonces
- **Notifications** — centre de notifications groupées
- **Paramètres** — profil, préférences, apparence

### Payload CMS (app/(payload)/admin/)

Interface d'administration pour les prêtres et bénévoles.
Collections : Paroisses, Annonces, Homélies, Événements, Intentions, Groupes, Missions, VieParoisse, Médias, Utilisateurs.

### API Routes

| Route             | Description                                  |
| ----------------- | -------------------------------------------- |
| `/api/auth/sync`  | Synchronisation Supabase Auth → Payload User |
| `/api/logs`       | Endpoint de logs structurés (Logtail)        |
| `/api/onboarding` | Acceptation CGU et onboarding utilisateur    |

### Services externes

| Service                    | Usage                                                                      |
| -------------------------- | -------------------------------------------------------------------------- |
| **Supabase**               | PostgreSQL (via Payload), Auth (magic link + Google), Storage S3, Realtime |
| **AELF**                   | API lectures liturgiques du jour (proxy cache 24h)                         |
| **WordPress diocèse**      | Sync événements via REST API (stub v1)                                     |
| **Resend**                 | Emails transactionnels et newsletter hebdo                                 |
| **Plausible**              | Analytics cookie-less                                                      |
| **Better Stack (Logtail)** | Logs structurés production                                                 |
| **Cloudflare Pages**       | Hébergement, CDN, Workers edge                                             |

## Décisions architecturales

Voir [ARCHITECTURE_DECISIONS.md](../../ARCHITECTURE_DECISIONS.md) pour les ADR complets (ADR-01 à ADR-13).
