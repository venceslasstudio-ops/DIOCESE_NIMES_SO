# Story 1.3 : Bootstrap Payload CMS v3 embarqué + adapter Postgres Supabase

Status: ready-for-dev

## Story

En tant que **développeur principal**,
je veux **Payload CMS v3 embarqué dans Next.js, accessible sur `/admin`, connecté à la base PostgreSQL Supabase via l'adapter `@payloadcms/db-postgres`, avec un super-admin seedable et une config minimaliste extensible**,
afin que **toutes les stories suivantes puissent ajouter des collections sans avoir à reconfigurer le CMS, et que les contributeurs puissent se connecter à un dashboard fonctionnel dès la fin de l'epic 1**.

## Acceptance Criteria

1. **AC-1** Payload CMS v3 (`payload@^3.x`) est installé avec les dépendances : `@payloadcms/db-postgres`, `@payloadcms/next`, `@payloadcms/richtext-lexical`, `sharp` (image processing).
2. **AC-2** Le fichier `payload.config.ts` à la racine du projet déclare :
   - `secret: process.env.PAYLOAD_SECRET` (avec error-throw si absent)
   - `db: postgresAdapter({ pool: { connectionString: process.env.DATABASE_URL } })` pointé sur Supabase
   - `editor: lexicalEditor({})` (config étendue en stories ultérieures)
   - `collections: []` (vide, ajoutées story par story)
   - `admin: { user: 'utilisateurs', importMap: {...} }` (sera complété par story 1.7)
   - `typescript: { outputFile: path.resolve(__dirname, 'payload-types.ts') }`
   - `sharp` pour la transformation d'images
3. **AC-3** La route `/admin` est branchée :
   - `app/(payload)/admin/[[...segments]]/page.tsx` rend le panel Payload
   - `app/(payload)/admin/[[...segments]]/not-found.tsx` est défini
   - `app/(payload)/api/[...slug]/route.ts` expose les API REST/GraphQL Payload
   - Le layout `(payload)/layout.tsx` est isolé du frontend (pas de navbar Liquid Glass dans l'admin)
4. **AC-4** Les variables d'environnement sont documentées dans `.env.example` :
   ```
   DATABASE_URL=postgres://postgres:[YOUR-PASSWORD]@db.[ref].supabase.co:5432/postgres
   PAYLOAD_SECRET=...generated 32-char hex...
   NEXT_PUBLIC_SITE_URL=http://localhost:3000
   ```
   Et dans `lib/env.ts` un parser Zod valide ces variables au démarrage (`getEnv()` qui throw si invalide).
5. **AC-5** Une **collection minimale `Utilisateurs`** est créée dans `collections/Utilisateurs.ts` (squelette uniquement, sera enrichie en story 1.7) :
   - `slug: 'utilisateurs'`
   - `auth: true` (mode auth Payload natif, sera bridgé Supabase en story 1.4)
   - `admin: { useAsTitle: 'email' }`
   - Champs : `email` (auto par auth), `nom` (text required)
6. **AC-6** Un script `pnpm payload migrate` génère la migration initiale à partir des collections déclarées (ici : `Utilisateurs`). La migration est commitée dans `migrations/`.
7. **AC-7** Un script `pnpm seed` (cf. `scripts/seed-bootstrap.ts`) crée un super-admin par défaut :
   - Email : `admin@nimes-sud.catholique.fr`
   - Password : `process.env.SEED_ADMIN_PASSWORD` (si absent, le script génère un password aléatoire et l'imprime une fois)
   - Le seed est idempotent (vérifie l'existence avant création)
8. **AC-8** Les types TypeScript de Payload sont auto-générés : `pnpm payload generate:types` produit `payload-types.ts`. Ce fichier est commité (auto-régénération en pre-commit ajoutée en story 1.9).
9. **AC-9** En local, `pnpm dev` ouvre `http://localhost:3000/admin` qui affiche le panel Payload (login form). Login avec le super-admin seedé fonctionne, le dashboard affiche la collection `Utilisateurs`.
10. **AC-10** Une vérification de connexion DB est ajoutée à `lib/db/health.ts` : exporte une fonction `pingDb()` qui exécute `SELECT 1` et retourne `{ ok: boolean, latency: number }`. Utilisable en healthcheck.
11. **AC-11** L'API REST Payload répond : `GET /api/utilisateurs` retourne 401 (non authentifié) ou la liste si JWT valide.
12. **AC-12** Le `next.config.js` est étendu avec `withPayload(...)` (helper de `@payloadcms/next/withPayload`).
13. **AC-13** La connexion Supabase utilise un **pooler** (transaction mode, port 6543) en production et le **direct connection** (5432) en dev pour les migrations — documenté dans `.env.example`.
14. **AC-14** La doc `_bmad-output/planning-artifacts/runbooks/payload-bootstrap.md` est créée avec les étapes : créer projet Supabase, récupérer connection strings, générer secret, lancer migrations, seed.

## Tasks / Subtasks

- [ ] **Task 1 — Installation des packages** (AC: #1)
  - [ ] 1.1 `pnpm add payload @payloadcms/db-postgres @payloadcms/next @payloadcms/richtext-lexical sharp`
  - [ ] 1.2 `pnpm add -D @types/node`
  - [ ] 1.3 Vérifier les versions stables récentes au moment du dev (Payload 3.x)

- [ ] **Task 2 — Fichier `payload.config.ts`** (AC: #2)
  - [ ] 2.1 Créer `payload.config.ts` à la racine
  - [ ] 2.2 Implémenter la config minimale (cf. AC-2)
  - [ ] 2.3 Importer `Utilisateurs` (collection créée Task 4)
  - [ ] 2.4 Configurer `typescript.outputFile`

- [ ] **Task 3 — Routes Next.js** (AC: #3, #12)
  - [ ] 3.1 Créer `app/(payload)/admin/[[...segments]]/page.tsx` qui exporte les composants `RootPage` de `@payloadcms/next/views`
  - [ ] 3.2 Créer `app/(payload)/admin/[[...segments]]/not-found.tsx` (NotFoundPage)
  - [ ] 3.3 Créer `app/(payload)/api/[...slug]/route.ts` qui exporte `REST_GET, REST_POST, REST_PATCH, REST_DELETE` (handlers de `@payloadcms/next/routes`)
  - [ ] 3.4 Créer `app/(payload)/api/graphql/route.ts` (handler GraphQL) — **optionnel**, on peut ne pas exposer GraphQL en v1 pour réduire la surface, à valider
  - [ ] 3.5 Créer `app/(payload)/layout.tsx` minimal (pas de navbar)
  - [ ] 3.6 Mettre à jour `next.config.mjs` avec `withPayload(nextConfig, { configPath: './payload.config.ts' })`

- [ ] **Task 4 — Collection Utilisateurs minimale** (AC: #5)
  - [ ] 4.1 Créer `collections/Utilisateurs.ts` avec slug, auth, fields minimaux, admin.useAsTitle
  - [ ] 4.2 Importer dans `payload.config.ts`

- [ ] **Task 5 — Variables d'environnement & validation** (AC: #4, #13)
  - [ ] 5.1 Créer `lib/env.ts` avec schéma Zod : `DATABASE_URL` (string url postgres), `PAYLOAD_SECRET` (min 32 chars), `NEXT_PUBLIC_SITE_URL` (url), `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SEED_ADMIN_PASSWORD` (optional)
  - [ ] 5.2 `pnpm add zod`
  - [ ] 5.3 Exporter `getEnv()` qui parse + cache + throw clair en cas d'erreur
  - [ ] 5.4 Créer `.env.example` complet avec commentaires pour chaque var (et lien vers Supabase dashboard)
  - [ ] 5.5 Vérifier `.gitignore` exclut bien `.env*` sauf `.env.example`

- [ ] **Task 6 — Migrations** (AC: #6)
  - [ ] 6.1 Ajouter scripts npm : `"payload": "payload"`, `"payload:migrate": "payload migrate"`, `"payload:migrate:create": "payload migrate:create"`, `"payload:generate:types": "payload generate:types"`
  - [ ] 6.2 Lancer `pnpm payload:migrate:create initial` — vérifier qu'un fichier `migrations/[timestamp]_initial.ts` est créé
  - [ ] 6.3 Lancer `pnpm payload:migrate` en local pour appliquer
  - [ ] 6.4 Vérifier sur Supabase Dashboard que les tables `utilisateurs` et `payload_*` (preferences, migrations) existent

- [ ] **Task 7 — Seed bootstrap super-admin** (AC: #7)
  - [ ] 7.1 Créer `scripts/seed-bootstrap.ts` : init Payload, vérifier si admin existe via `payload.find({ collection: 'utilisateurs', where: { email: { equals: 'admin@nimes-sud.catholique.fr' }}})`, créer si absent
  - [ ] 7.2 Si `SEED_ADMIN_PASSWORD` absent : générer via `crypto.randomBytes(16).toString('hex')` et `console.log` (1 fois, à copier dans le password manager)
  - [ ] 7.3 Ajouter `"seed": "tsx scripts/seed-bootstrap.ts"` dans package.json
  - [ ] 7.4 `pnpm add -D tsx`
  - [ ] 7.5 Tester : `pnpm seed` 2 fois → la 2ème fois doit dire "Admin déjà présent, skip"

- [ ] **Task 8 — Génération des types** (AC: #8)
  - [ ] 8.1 Lancer `pnpm payload:generate:types` — vérifier que `payload-types.ts` est créé à la racine
  - [ ] 8.2 Ajouter le fichier au git (commit séparé `feat(payload): generate types`)

- [ ] **Task 9 — Healthcheck DB** (AC: #10)
  - [ ] 9.1 Créer `lib/db/health.ts` qui utilise `getPayload()` et exécute une requête simple
  - [ ] 9.2 Créer `app/api/health/route.ts` (GET) qui retourne `{ db: pingDb(), payload: 'ok', timestamp: ... }` — utile pour story 1.18 et UptimeRobot

- [ ] **Task 10 — Documentation runbook** (AC: #14)
  - [ ] 10.1 Créer `docs/runbooks/payload-bootstrap.md`
  - [ ] 10.2 Inclure : prérequis Supabase, génération secret (`openssl rand -hex 32`), connexion en dev (port 5432) vs prod (pooler 6543), troubleshooting connexions, rotation des secrets

- [ ] **Task 11 — Validation E2E manuelle** (AC: #9, #11)
  - [ ] 11.1 `pnpm dev` → ouvrir `http://localhost:3000/admin` → voir login Payload
  - [ ] 11.2 Login avec super-admin → dashboard accessible, collection Utilisateurs visible
  - [ ] 11.3 `curl http://localhost:3000/api/utilisateurs` → 401
  - [ ] 11.4 Créer un user de test via UI admin, vérifier qu'il apparaît dans Supabase Studio
  - [ ] 11.5 `curl http://localhost:3000/api/health` → `{ db: { ok: true, latency: <100ms } }`

## Dev Notes

### Pourquoi Payload v3 et pas v2

Payload 3 est la première version **nativement Next.js App Router** (release 2024). Avantages :
- Embarqué dans Next.js, pas de second process à déployer (clé pour Cloudflare Pages — un seul déploiement).
- Auth, REST, GraphQL, Lexical, et le panel admin tournent dans le même Node runtime.
- Compatible Cloudflare Pages via `@cloudflare/next-on-pages` (story 1.13) avec quelques limitations connues à anticiper.

### Limitations Cloudflare Pages à anticiper

- **Sharp** ne fonctionne **pas** sur Cloudflare Workers (binaires natifs). Solution : on utilisera Sharp pour le dev et Supabase Storage transformations + `next/image` Cloudflare Loader en prod (à configurer en story 1.8 / 1.13).
- **Pool size** : Cloudflare Workers ne maintient pas un pool persistant. Utiliser `pool: { max: 1 }` en prod et compter sur Supabase Pooler (PgBouncer en transaction mode) pour la concurrence.
- **Migrations** : à exécuter en CI ou en local, jamais à runtime sur Cloudflare.

### Choix : direct connection vs pooler Supabase

| Usage | Connection string | Port |
|-------|-------------------|------|
| Dev local | `db.[ref].supabase.co` | 5432 (direct) |
| Migrations CI | `db.[ref].supabase.co` | 5432 (direct, transactions DDL) |
| Production runtime | `aws-0-eu-west-3.pooler.supabase.com` | 6543 (transaction pooler) |

**Critique** : `DATABASE_URL` en prod **doit** pointer sur le pooler (sinon limites de connexions Supabase free tier dépassées). Variable séparée `DATABASE_URL_MIGRATE` pour les migrations CI.

### Pièges à éviter

- ❌ Ne **PAS** mettre les credentials Supabase en clair dans `payload.config.ts` — toujours via `process.env`.
- ❌ Ne **PAS** committer `.env.local` ou `payload-types.ts` avec des secrets dedans (vérifier qu'aucun secret ne fuite).
- ❌ Ne **PAS** créer la collection `Utilisateurs` complète maintenant — c'est l'objet de la story 1.7. Ici on fait un **squelette minimum** pour que Payload boote.
- ❌ Ne **PAS** activer GraphQL si on n'en a pas besoin (réduit la surface d'attaque). À discuter avant de l'activer.
- ❌ Ne **PAS** oublier `withPayload` dans `next.config.mjs` — sans ça, le routing admin casse.

### Project Structure Notes

```
payload.config.ts                 # Racine
collections/
  └── Utilisateurs.ts             # Squelette ici (étendu en story 1.7)
migrations/
  └── [timestamp]_initial.ts      # Auto-généré
scripts/
  └── seed-bootstrap.ts           # Seed admin
lib/
  ├── env.ts                       # Validation Zod env
  └── db/health.ts                 # Healthcheck DB
app/
  ├── (payload)/
  │   ├── layout.tsx
  │   ├── admin/[[...segments]]/page.tsx
  │   ├── admin/[[...segments]]/not-found.tsx
  │   └── api/[...slug]/route.ts
  └── api/health/route.ts
payload-types.ts                  # Auto-généré
docs/runbooks/payload-bootstrap.md
```

### Previous Story Intelligence

- Story 1.1 : a posé la structure `app/(frontend)/` et `app/(payload)/` (vide). Cette story remplit `(payload)/`.
- Story 1.2 : a créé `app/globals.css` et le design system. La page admin Payload utilise ses propres styles (n'hérite pas de globals.css par défaut, c'est OK).

### References

- [Source: .claude/architecture.md ADR-01, ADR-02, ADR-03, "Schéma de données" Utilisateurs, "Flux d'authentification"]
- [Source: .claude/CLAUDE.md "Stack technique", "Payload CMS"]
- Payload v3 docs : https://payloadcms.com/docs
- `@payloadcms/db-postgres` : https://payloadcms.com/docs/database/postgres
- Next.js + Payload guide : https://payloadcms.com/docs/getting-started/installation#nextjs
- Supabase pooling : https://supabase.com/docs/guides/database/connecting-to-postgres#connection-pooler

### Library/Framework Requirements

- `payload@^3.x`
- `@payloadcms/db-postgres@^3.x`
- `@payloadcms/next@^3.x`
- `@payloadcms/richtext-lexical@^3.x`
- `sharp@^0.33`
- `zod@^3.x`
- `tsx@^4.x` (dev, pour run scripts)

### Testing Requirements

- Pas de tests unitaires/E2E (infra story 1.15).
- **Validation manuelle** :
  - `pnpm dev` ouvre `/admin` ✓
  - Login super-admin ✓
  - `curl /api/health` → 200 ✓
  - `curl /api/utilisateurs` → 401 ✓

### Critical Architecture Decisions Reaffirmed

- **Payload + Postgres adapter** (ADR-01, ADR-02) : non-négociable. Pas de Strapi, Sanity, etc.
- **Auth Payload natif d'abord** : on bridge Supabase Auth en story 1.4 (les utilisateurs Supabase deviendront primaires, mais Payload `auth: true` reste pour l'admin).
- **Single deployment** : tout dans Next.js, pas de service Payload séparé.

## Dev Agent Record

### Agent Model Used
### Debug Log References
### Completion Notes List
### File List
