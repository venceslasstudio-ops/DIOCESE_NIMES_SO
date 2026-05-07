# Story 1.4 : Supabase Auth + bridge Payload Utilisateurs

Status: ready-for-dev

## Story

En tant qu'**utilisateur de la PWA**,
je veux **me connecter via Magic Link email ou Google OAuth**,
afin que **je puisse accéder à mon profil, recevoir des notifications et participer à la communauté sans avoir à mémoriser un mot de passe**.

En tant que **développeur principal**, je veux **un bridge propre entre Supabase Auth (source de vérité) et Payload `Utilisateurs` (qui porte les rôles, paroisses, prefs)**, afin que **toutes les stories suivantes puissent appeler `getCurrentUser()` côté server et obtenir un user typé Payload sans gérer la complexité de la double-source**.

## Acceptance Criteria

1. **AC-1** Supabase JS client v2 est installé et deux clients sont disponibles :
   - `lib/supabase/server.ts` : `createClient()` server-side qui lit le cookie httpOnly via `cookies()` de Next.js
   - `lib/supabase/client.ts` : `createBrowserClient()` côté client (Supabase JS browser)
   - Les types Supabase sont générés via `supabase gen types typescript` et stockés dans `lib/supabase/database.types.ts`
2. **AC-2** Supabase Auth est configuré dans le dashboard pour :
   - **Email Magic Link** activé (sans mot de passe)
   - **Google OAuth** activé (Client ID + Secret stockés dans Supabase Auth providers, pas dans notre `.env`)
   - **Redirect URLs** : `http://localhost:3000/auth/callback`, `https://[preview].pages.dev/auth/callback`, `https://nimes-sud.catholique.fr/auth/callback`
   - **Email templates** customisés (FR, design Aura sobre)
   - **Site URL** : `https://nimes-sud.catholique.fr`
3. **AC-3** Le bridge **Supabase ↔ Payload** fonctionne :
   - Trigger Postgres dans Supabase : à chaque insert dans `auth.users`, créer une ligne dans `public.utilisateurs` avec le même `id` (uuid), email, role par défaut `utilisateur`, `verifie: false`
   - Le trigger gère aussi les updates (sync email change, soft delete via `auth.users.deleted_at` → mark `utilisateurs.archived: true`)
   - Migration SQL versionnée dans `supabase/migrations/[timestamp]_auth_bridge.sql`, appliquée via `supabase db push`
4. **AC-4** La collection Payload `Utilisateurs` (de la story 1.3) est étendue avec :
   - Champ `supabase_uid: text` (unique, indexed)
   - Désactivation de l'auth Payload native (`auth: false`) — Payload n'authentifie plus, il **autorise** uniquement
   - Hook `beforeOperation` qui résout `supabase_uid` depuis le cookie pour identifier l'utilisateur Payload courant lors d'opérations API
   - Note : la collection sera entièrement définie en story 1.7 — ici on fait juste l'ajout du champ et le hook minimal
5. **AC-5** L'admin Payload `/admin` utilise un **second système d'auth** : seuls les utilisateurs `super-admin` peuvent y entrer. Le bridge utilise un middleware Next.js qui :
   - Lit la session Supabase
   - Charge le user Payload correspondant (par `supabase_uid`)
   - Vérifie `role === 'super-admin' || 'pretre' || 'contributeur' || 'moderateur'` (les 4 rôles autorisés en admin)
   - Sinon, redirect vers `/admin/login` (page custom qui propose Magic Link)
6. **AC-6** Helper `lib/auth/getCurrentUser.ts` : `async function getCurrentUser(): Promise<UtilisateurAvecParoisses | null>`. Utilise `cookies()` + Supabase client server + Payload `findOne` chained. Ne throw jamais, retourne `null` si non authentifié. Cache `unstable_cache` 0s mais memoize **par requête** via `cache()` de React.
7. **AC-7** Helper `lib/auth/requireAuth.ts` : `requireAuth()` (throw 401 redirect `/connexion?next=`) et `requireRole(...roles)` (throw 403). Utilisable dans Server Components ou route handlers.
8. **AC-8** Page `/connexion` (couverte plus en détail story 1.17) propose :
   - Magic Link (input email + bouton "Recevoir le lien")
   - Google OAuth (bouton "Continuer avec Google")
   - Lien "Pourquoi se connecter ?" qui ouvre une dialog explicative
9. **AC-9** Route `/auth/callback` :
   - Reçoit le `code` Supabase OAuth/MagicLink
   - Appelle `supabase.auth.exchangeCodeForSession(code)`
   - Setup le cookie httpOnly
   - Appelle un endpoint interne `/api/auth/sync` qui crée/met à jour le user Payload (au cas où le trigger Postgres n'aurait pas opéré, ex. premier login d'un user existant)
   - Redirige vers `?next=` ou `/onboarding` si nouveau, sinon `/`
10. **AC-10** **Edge runtime sécurité** : les routes auth (`/auth/callback`, `/api/auth/*`) tournent en Node.js runtime (pas Edge), car Payload nécessite Node. La home page peut tourner Edge plus tard, mais pas dans cette story.
11. **AC-11** Le **logout** est implémenté : route `/api/auth/logout` (POST), appelle `supabase.auth.signOut()`, supprime cookie, redirige `/`.
12. **AC-12** Test E2E manuel : Magic Link → email reçu (vérifier inbox réelle ou via Supabase dashboard "Auth Users" → "Invite link"), clic → `/auth/callback` → user créé en Payload + Supabase → redirect `/onboarding`.
13. **AC-13** Test : Google OAuth → consent Google → callback → user créé/connecté.
14. **AC-14** Sécurité : le secret service_role Supabase **n'est utilisé que côté server**, jamais bundled dans le client. Vérifier le bundle final qu'aucune occurrence ne fuite (`pnpm build && grep -r "SERVICE_ROLE" .next/static`).

## Tasks / Subtasks

- [ ] **Task 1 — Configuration Supabase Auth dashboard** (AC: #2)
  - [ ] 1.1 Connexion au dashboard Supabase du projet
  - [ ] 1.2 Activer Email Magic Link (Auth > Providers > Email)
  - [ ] 1.3 Configurer Google OAuth (créer un OAuth client dans Google Cloud Console, copier client ID + secret dans Supabase)
  - [ ] 1.4 Ajouter les Redirect URLs (localhost + preview wildcard `*.pages.dev` + prod)
  - [ ] 1.5 Customiser le template email Magic Link (FR, mention paroisse, sobre)
  - [ ] 1.6 Définir Site URL = `http://localhost:3000` en dev (sera changé prod en story 9.6)

- [ ] **Task 2 — Installer Supabase JS** (AC: #1)
  - [ ] 2.1 `pnpm add @supabase/supabase-js @supabase/ssr`
  - [ ] 2.2 Créer `lib/supabase/server.ts` (server client utilisant `@supabase/ssr` + `next/headers`)
  - [ ] 2.3 Créer `lib/supabase/client.ts` (browser client)
  - [ ] 2.4 Créer `lib/supabase/middleware.ts` (helper pour Next middleware refresh session)
  - [ ] 2.5 Générer les types : `pnpm dlx supabase gen types typescript --project-id [ref] > lib/supabase/database.types.ts`
  - [ ] 2.6 Ajouter script npm : `"supabase:types": "supabase gen types typescript --project-id [ref] > lib/supabase/database.types.ts"`

- [ ] **Task 3 — Trigger Postgres bridge auth.users → public.utilisateurs** (AC: #3)
  - [ ] 3.1 Installer Supabase CLI : `pnpm add -D supabase` (ou `brew install supabase/tap/supabase`)
  - [ ] 3.2 `supabase init` (si pas déjà fait)
  - [ ] 3.3 `supabase link --project-ref [ref]`
  - [ ] 3.4 Créer `supabase/migrations/[timestamp]_auth_bridge.sql` :
    ```sql
    -- Trigger insert
    create or replace function public.handle_new_auth_user()
    returns trigger as $$
    begin
      insert into public.utilisateurs (id, supabase_uid, email, nom, role, verifie)
      values (new.id, new.id::text, new.email,
              coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
              'utilisateur', false);
      return new;
    end;
    $$ language plpgsql security definer;

    create trigger on_auth_user_created
      after insert on auth.users
      for each row execute function public.handle_new_auth_user();

    -- Trigger update email
    create or replace function public.handle_auth_user_email_change()
    returns trigger as $$
    begin
      if old.email is distinct from new.email then
        update public.utilisateurs set email = new.email where supabase_uid = new.id::text;
      end if;
      return new;
    end;
    $$ language plpgsql security definer;

    create trigger on_auth_user_updated
      after update on auth.users
      for each row execute function public.handle_auth_user_email_change();
    ```
  - [ ] 3.5 `supabase db push` pour appliquer
  - [ ] 3.6 Test : créer un user via Supabase Auth dashboard → vérifier ligne créée dans `utilisateurs`

- [ ] **Task 4 — Adapter la collection Utilisateurs Payload** (AC: #4)
  - [ ] 4.1 Modifier `collections/Utilisateurs.ts` : retirer `auth: true` (sera `auth: false`)
  - [ ] 4.2 Ajouter champ `supabase_uid: { type: 'text', unique: true, index: true, required: true, admin: { readOnly: true } }`
  - [ ] 4.3 Hook `beforeOperation`: si pas de `req.user`, lire le cookie Supabase, charger user, peupler `req.user`
  - [ ] 4.4 Régénérer types : `pnpm payload:generate:types`
  - [ ] 4.5 Créer migration : `pnpm payload:migrate:create supabase-bridge`
  - [ ] 4.6 Appliquer : `pnpm payload:migrate`

- [ ] **Task 5 — Helpers auth** (AC: #6, #7)
  - [ ] 5.1 Créer `lib/auth/getCurrentUser.ts` :
    ```ts
    import { cache } from 'react'
    export const getCurrentUser = cache(async () => {
      const supabase = await createServerClient()
      const { data: { user: sbUser } } = await supabase.auth.getUser()
      if (!sbUser) return null
      const payload = await getPayloadHMR()
      const { docs } = await payload.find({
        collection: 'utilisateurs',
        where: { supabase_uid: { equals: sbUser.id } },
        depth: 2, // pour charger les paroisses relationnées
        limit: 1,
      })
      return docs[0] ?? null
    })
    ```
  - [ ] 5.2 Créer `lib/auth/requireAuth.ts` avec `requireAuth()`, `requireRole(...roles)`, `requireParish(slug)` (le dernier vérifie que l'user a au moins une paroisse_contrib match)
  - [ ] 5.3 Tests unitaires en story 1.15 (placeholder ici)

- [ ] **Task 6 — Middleware admin Payload** (AC: #5)
  - [ ] 6.1 Créer `middleware.ts` à la racine
  - [ ] 6.2 Matcher `/admin/:path*`
  - [ ] 6.3 Lire session Supabase, vérifier user Payload, vérifier rôle dans `['super-admin', 'pretre', 'contributeur', 'moderateur']`
  - [ ] 6.4 Sinon redirect `/admin/login?next=...`
  - [ ] 6.5 Créer `app/(frontend)/admin/login/page.tsx` (page hors route group payload, accessible publiquement)

- [ ] **Task 7 — Routes auth** (AC: #9, #11)
  - [ ] 7.1 Créer `app/auth/callback/route.ts` (GET) — exchange code + sync user + redirect
  - [ ] 7.2 Créer `app/api/auth/sync/route.ts` (POST) — idempotent, met à jour user Payload depuis Supabase
  - [ ] 7.3 Créer `app/api/auth/logout/route.ts` (POST)

- [ ] **Task 8 — Validation sécurité bundle** (AC: #14)
  - [ ] 8.1 `pnpm build`
  - [ ] 8.2 `grep -r "SERVICE_ROLE\|service_role" .next/static` → doit être vide
  - [ ] 8.3 Documenter dans le runbook que `SUPABASE_SERVICE_ROLE_KEY` n'est lu **que** dans des modules `'use server'` ou route handlers

- [ ] **Task 9 — Test E2E manuel** (AC: #12, #13)
  - [ ] 9.1 Magic Link : aller sur `/connexion`, entrer email, ouvrir email reçu, cliquer lien → vérifier callback → user en DB
  - [ ] 9.2 Google OAuth : cliquer "Continuer avec Google" → consent → callback → user en DB
  - [ ] 9.3 Logout depuis un menu (placé dans la page de profil minimale) → cookie supprimé, redirection home

## Dev Notes

### Pourquoi Supabase Auth, pas Payload Auth natif

- **Magic Link + Google OAuth** sont plug & play dans Supabase, alors que Payload nécessite des plugins tiers + plus de code.
- Supabase gère l'envoi d'emails Auth (template + provider SMTP intégré), pas besoin de configurer Resend pour ça.
- **Sécurité** : le hashing/storage des tokens est géré par Supabase (audité, RGPD-compliant).
- Payload reste utile comme **couche d'autorisation et données métier** (rôles, paroisses, préfs notifs).

### Architecture du bridge

```
┌──────────────────┐
│  auth.users      │  ← source de vérité Supabase
│  (Supabase)      │
└────────┬─────────┘
         │ trigger Postgres
         ▼
┌──────────────────┐
│  public.utilisat │  ← extended user data Payload
│  (Payload)       │
└──────────────────┘
```

**Règle d'or** : on ne crée jamais un user Payload directement (pas via `payload.create({collection: 'utilisateurs', ...})`). Le seul flow est : `supabase.auth.signInWithOtp` → trigger → Payload row.

**Exception** : le seed admin (story 1.3) crée un user en bypass — à corriger ici en convertissant le seed pour passer par Supabase Auth Admin API (`supabase.auth.admin.createUser({email, password, email_confirm: true})`).

### React `cache()` vs `unstable_cache`

- `cache()` de React = mémoization **par requête** (chaque request tree). Idéal pour `getCurrentUser` car on veut éviter d'appeler 5x Supabase si plusieurs Server Components l'utilisent dans la même page.
- `unstable_cache` de Next = cache **inter-requêtes** (revalidation par tag/durée). Pas adapté pour user (varie par request).

### Pièges à éviter

- ❌ Ne **PAS** stocker `SUPABASE_SERVICE_ROLE_KEY` accessible côté client. Vérifier qu'aucun composant client ne l'importe.
- ❌ Ne **PAS** faire confiance au cookie sans appeler `supabase.auth.getUser()` (qui valide le JWT). `getSession()` ne valide pas — ne pas l'utiliser pour vérifier l'authentification.
- ❌ Ne **PAS** créer le user Payload depuis le client — toujours via le trigger Postgres ou un endpoint server.
- ❌ Ne **PAS** désactiver le trigger en prod par mégarde (risque : nouveau user Supabase sans pendant Payload, l'app crashe au login).
- ❌ Ne **PAS** mettre la route `/auth/callback` en Edge runtime (Payload import = Node).

### Sécurité RGPD

- Supabase Auth respecte le RGPD (chiffrement at-rest, EU region disponible).
- Pour la suppression compte (story 6.7), il faudra :
  1. Supprimer `auth.users` row (Supabase admin API)
  2. Le trigger `on_auth_user_deleted` (à ajouter en story 6.7) marquera `utilisateurs.archived = true` ou supprimera (selon politique de rétention).

### Pourquoi le trigger Postgres vs un appel TS

Plus robuste : si l'app crashe entre le signup et la création Payload, le trigger garantit la cohérence. Et c'est plus rapide (1 round-trip DB).

### Project Structure Notes

```
lib/
  supabase/
    server.ts            # createServerClient avec cookies()
    client.ts            # createBrowserClient
    middleware.ts        # refreshSession helper
    database.types.ts    # auto-généré
  auth/
    getCurrentUser.ts
    requireAuth.ts
supabase/
  migrations/
    [ts]_auth_bridge.sql
  config.toml            # généré par supabase init
middleware.ts            # racine, pour /admin
app/
  auth/callback/route.ts
  api/auth/
    sync/route.ts
    logout/route.ts
```

### Previous Story Intelligence

- Story 1.3 a créé `Utilisateurs` avec `auth: true`. **Cette story bascule en `auth: false`** car Supabase devient la source de vérité.
- Le seed admin de 1.3 doit être adapté pour utiliser Supabase Auth Admin API.

### References

- [Source: .claude/architecture.md "Flux d'authentification"]
- [Source: .claude/CLAUDE.md "Auth"]
- [Source: .claude/PRD.md NFR-05 (RGPD)]
- Supabase Auth + Next.js : https://supabase.com/docs/guides/auth/server-side/nextjs
- `@supabase/ssr` : https://github.com/supabase/auth-helpers/blob/main/packages/ssr/README.md
- Supabase triggers : https://supabase.com/docs/guides/database/postgres/triggers

### Library/Framework Requirements

- `@supabase/supabase-js@^2.x`
- `@supabase/ssr@^0.5.x`
- `supabase@^1.x` (CLI, dev dep)

### Testing Requirements

- **E2E manuels** détaillés dans Task 9
- **Test Playwright à écrire en story 1.15** : login Magic Link mocké (Supabase fournit un endpoint admin pour générer un Magic Link de test).

## Dev Agent Record

### Agent Model Used
### Debug Log References
### Completion Notes List
### File List
