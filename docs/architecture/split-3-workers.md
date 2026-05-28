# Architecture — Split en 3 workers Cloudflare

> **Décision** : 2026-05-28 — passage d'un monolithe Next.js / Payload à une architecture en 3 workers Cloudflare distincts pour respecter la limite de 10 MiB compressed par worker et clarifier la séparation des responsabilités.

## Contexte

L'app Paroisse Nîmes Sud-Ouest était initialement déployée comme un seul Next.js sur Cloudflare Workers via `@opennextjs/cloudflare`. Le bundle final atteignait 10.75 MiB gzip (sous Workers Paid) et dépassait largement les 3 MiB de Workers Free.

Trois constats ont conduit au split :

1. **Coût** : rester sur Workers Free coûte $0 mais impose 3 MiB par worker (insuffisant pour notre stack monolithique).
2. **UX** : l'interface Payload auto-générée n'est pas intuitive pour les contributeurs. Une UI custom est requise.
3. **Sécurité** : isoler l'admin sur un domaine séparé réduit la surface d'attaque sur le public.

## Architecture cible

```
                    ┌──────────────────────────────────┐
                    │     Supabase (DB + Auth + S3)    │
                    │   Partagée par les 3 workers     │
                    └─────────┬───────┬────────────────┘
                              │       │
        ┌─────────────────────┘       └─────────────────────┐
        │                                                    │
┌───────▼─────────────┐  ┌──────────────────────┐  ┌────────▼───────────┐
│ worker-paroissien   │  │ worker-contributeur  │  │ worker-crons       │
│ nimes-sud.../*      │  │ admin.nimes-sud.../* │  │ background jobs    │
│                     │  │                      │  │                    │
│ Bundle ~2.5-3 MiB   │  │ Bundle ~5-6 MiB      │  │ Bundle ~3-4 MiB    │
│ Workers Free OK     │  │ Workers Paid requis  │  │ Workers Paid       │
│                     │  │                      │  │                    │
│ Read-only Payload   │  │ Read+write Payload   │  │ Heavy deps :       │
│ Pages publiques     │  │ UI custom React+UI   │  │ - openpgp          │
│ /api/auth, /api/me  │  │ /api/admin/*         │  │ - @react-pdf       │
│ /api/notifications  │  │ Modération           │  │ - @react-email     │
│ /api/push subscribe │  │ Création contenu     │  │ - jszip, linkedom  │
│ /api/cron (légers)  │  │ Gestion équipe       │  │ - web-push send    │
│ Service Worker PWA  │  │ Service Worker PWA   │  │ - sync WordPress   │
│                     │  │                      │  │ - backup GPG       │
└─────────────────────┘  └──────────────────────┘  └────────────────────┘
```

## Plan de déploiement échelonné

### Phase A — Paroissien seul (CF Workers Free, $0/mois)

L'app paroissien va en ligne en premier. Pendant cette phase :

- Les paroissiens utilisent l'app PWA publique normalement.
- L'admin de Samy reste en local (`pnpm dev → localhost:3000/admin`) — écrit dans la DB Supabase **production**, donc les paroissiens voient le contenu en live.
- Les crons lourds sont **désactivés** pendant cette phase (digest, backup, feuilles PDF). Pas critique : pas d'envoi de newsletter automatique, pas de backups chiffrés. Acceptable pour la phase pilote.

### Phase B — Ajout contributeurs (CF Workers Paid, $5/mois)

Une fois l'UI contributeur prête (designée par Claude Design puis implémentée) :

- Upgrade vers Workers Paid (couvre tous les workers du compte).
- Déploiement de `worker-contributeur` sur `admin.nimes-sud.catholique.fr`.
- Déploiement de `worker-crons` (digest, backups, feuilles PDF).
- Les contributeurs migrent du local vers le nouveau panneau d'administration.

## Découpage par responsabilité

### worker-paroissien

**Pages** :

- `/` (accueil avec sélection paroisse + feed)
- `/prier/*` (lectures, intentions soumises, homélies en lecture)
- `/communaute/*` (calendrier, groupes, bénévolat, annonces — lecture)
- `/paroisses/[slug]` (fiche paroisse)
- `/equipe/[slug]` (profil équipe)
- `/notifications`, `/parametres`, `/connexion`, `/auth/callback`
- `/messagerie/*` (messagerie entre paroissiens connectés-vérifiés)
- `/onboarding`, `/i/[code]` (invitations QR)
- `/newsletter`, `/dons`, `/mentions-legales`, `/politique-de-confidentialite`, `/cgu`
- `/recherche` (Meilisearch front-end)
- `/maintenance`, `/offline`, `/[...not_found]`

**API** :

- `/api/auth/*`, `/api/profile/*`, `/api/notifications/*`
- `/api/push/subscribe`, `/api/push/unsubscribe`, `/api/push/vapid-public-key`
- `/api/preferences/*`, `/api/account/*`, `/api/verification/*`
- `/api/calendar/*`, `/api/calendar-tokens/*`
- `/api/intentions` (soumission), `/api/commentaires` (création/lecture)
- `/api/moderation/signaler` (signalement par paroissien)
- `/api/newsletter/subscribe`, `/api/newsletter/unsubscribe`
- `/api/digest/cancel`, `/api/digest/unsubscribe`, `/api/digest/validate`
- `/api/horaires/next-mass`, `/api/feuille/[paroisse]` (lecture PDF généré)
- `/api/health`, `/api/csp-report`, `/api/logs/client-error`
- `/api/search`, `/api/avatars/saints`
- `/api/inscription/cancel/[token]` (désinscription événement)
- `/api/blocked-users/*` (blocage entre paroissiens)

**Crons légers (à garder ici)** :

- `/api/cron/notifications-cleanup`
- `/api/cron/calendar-tokens-cleanup`
- `/api/cron/event-reminders`
- `/api/cron/push-cleanup`
- `/api/crons/expire-petites-annonces`

### worker-contributeur

**Pages** (toutes après auth + check rôle ≥ moderateur) :

- `/` Dashboard (vue adaptée au rôle)
- `/annonces`, `/evenements`, `/intentions` (gestion)
- `/homelies` (création prêtre)
- `/vie-paroisse` (décès, mariages, baptêmes)
- `/equipe`, `/groupes`, `/missions`
- `/moderation` (signalements, comptes, audit log)
- `/newsletter` (digest, abonnés)
- `/feuille-paroissiale` (déclencher regen)
- `/dons`, `/wp-sync`, `/backups`
- `/parametres` (super-admin uniquement)
- `/mon-compte`

**API** :

- `/api/admin/*` (toutes)
- Routes de création/édition collections (annonces, événements, etc.)

**Pas dans cette app** :

- `@payloadcms/ui` (zéro import)
- `app/(payload)/admin/*` (l'UI Payload auto-générée)

### worker-crons

**Triggers Cloudflare Cron** (cf wrangler.toml.pages-legacy.bak pour la liste) :

- Digest hebdomadaire (compose + send via Resend + @react-email)
- Backups : Postgres, Storage, Auth (GPG-encrypted via openpgp)
- Feuilles paroissiales PDF (via @react-pdf/renderer)
- Sync WordPress diocèse
- Sync campagnes dons
- Search index reindexation
- Broadcast légal (RGPD)

**Dispatché par** : `wrangler triggers` (cron syntaxe `*/5 * * * *` etc.)

## Code partagé (packages/)

Pour éviter la duplication, certains modules sont mutualisés :

### `packages/payload-config`

- `payload.config.ts` — config Payload unique
- `collections/*` — toutes les collections
- `globals/*` — Settings, LegalVersions, Branding
- `hooks/*` — sync WordPress, modération, etc.
- Exporté en tant que `@nso/payload-config` (workspace alias)

### `packages/shared`

- `lib/env.ts` — validation Zod environnement
- `lib/supabase/*` — bridges auth
- `lib/payload/getPayload.ts` — helper avec build-phase stub
- `lib/rate-limit/kv.ts` — CF KV rate limiter
- `lib/logger.ts` — pino
- `lib/security/*` — cookie signing, HMAC
- Types Payload générés (`payload-types.ts`)
- Helpers métier non-UI (`lib/paroisses/*`, `lib/calendar/*`, `lib/aelf/*`)

### `packages/ui`

- `components/design-system/primitives.tsx`
- `components/ui/*` (Radix-based : button, select, dialog, etc.)
- CSS vars Aura (`globals.css` partagé)
- Hooks UI partagés (`use-debounce`, etc.)

### `packages/sw`

- Service Worker config commune (manifest base, icônes, push handler)
- Override par app pour scope spécifique

## Auth partagée

L'auth Supabase utilise un cookie `sb-*` avec domaine `.nimes-sud.catholique.fr` (à configurer dans Supabase project settings → Auth → URL configuration). Les 2 webapps PWA partagent ainsi la session.

Le mapping Supabase user → Payload Utilisateurs role se fait via :

- `lib/supabase/server.ts` lit le JWT
- `lib/payload/getPayloadUser.ts` retrouve l'Utilisateur Payload via `supabaseId`
- Le rôle est dans `Utilisateurs.role` (paroissien | utilisateur-verifie | moderateur | contributeur | pretre | super-admin)

Les 2 apps peuvent appliquer leurs propres règles d'accès (page-level + middleware) basées sur ce rôle.

## DNS

- `nimes-sud.catholique.fr` → CNAME `worker-paroissien.{account}.workers.dev`
- `admin.nimes-sud.catholique.fr` → CNAME `worker-contributeur.{account}.workers.dev`
- `worker-crons.{account}.workers.dev` (pas de DNS custom — invoqué par CF cron triggers internes)

Pendant Phase A (Free Tier paroissien) : utiliser directement `worker-paroissien.{account}.workers.dev` sans DNS custom.

## Migration des données

**Zéro migration de données.** La DB Supabase reste unique et partagée. Les 3 workers lisent/écrivent dans les mêmes collections Payload.

## Historique des décisions

- **2026-05-27** : tentative déploiement mono-worker → bundle 10.75 MiB gzip > 3 MiB Free.
- **2026-05-27** : optimisations bundle agressives (jsdom→sanitize-html, patches pnpm prettier/react-pdf/openpgp/sentry) → 8.17 MiB gzip local mais toujours > 3 MiB Free.
- **2026-05-28** : décision split en 3 workers.

## Risques connus

1. **Code dupliqué entre apps** si packages/ pas suffisamment exhaustifs. Mitigation : faire des PRs régulières d'extraction quand on détecte un copier-coller.
2. **Session non partagée si DNS pas configuré sur `.nimes-sud.catholique.fr`** (cookies scope par défaut sur sous-domaine exact). Mitigation : configurer Supabase Auth URL/redirects en conséquence.
3. **Latence inter-workers si paroissien doit appeler une API du contributeur** (par exemple pour des notifs). Mitigation : éviter ce pattern, dupliquer la logique si besoin, ou utiliser CF service bindings (worker → worker direct).
4. **Bundle paroissien à 3 MiB ± marge** : si on dépasse Free Tier, retomber sur Paid n'est pas dramatique ($5/mois unique pour tout le compte).

## Suivi des phases

| Phase | Description                                   | Statut   | Date       |
| ----- | --------------------------------------------- | -------- | ---------- |
| 0     | Cleanup deps inutilisées                      | en cours | 2026-05-28 |
| 1     | Scaffolding monorepo (apps/ + packages/)      | à faire  | —          |
| 2     | Worker paroissien opérationnel sur CF Free    | à faire  | —          |
| 3     | UI contributeur custom (Claude Design + impl) | à faire  | —          |
| 4     | Worker crons autonome                         | à faire  | —          |
| 5     | Déploiement final + DNS + upgrade Paid        | à faire  | —          |
