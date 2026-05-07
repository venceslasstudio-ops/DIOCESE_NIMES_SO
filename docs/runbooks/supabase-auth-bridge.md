# Runbook — Supabase Auth + bridge Payload (story 1.4)

## 0. Vue d'ensemble

```
auth.users (Supabase) ──[trigger Postgres]──> public.utilisateurs (Payload)
        ▲
        │ Magic Link / Google OAuth
   /admin-login → /auth/callback → /api/auth/sync
```

Source de vérité auth = Supabase. Payload `utilisateurs` reçoit les
champs métier (rôle, etc.) et l'autorisation. Pas de password Payload.

## 1. Actions dashboard Supabase (à faire manuellement)

Dashboard : <https://supabase.com/dashboard/project/pwkguejpxaiilzdajlkk>

### 1.1 Authentication → Sign In / Up

- **Allow new users to sign up** → ✅ ON
- **Confirm email** → ✅ ON (dispo via Magic Link, sécurité de base)

### 1.2 Authentication → Providers

#### Email

- **Enable Email provider** → ✅ ON
- **Confirm email** → ON
- **Enable Magic Link** → ✅ ON (pas de password)

#### Google

1. Console Google Cloud → APIs & Services → Credentials
2. Create OAuth client ID → Web application
3. Authorized redirect URI :
   `https://pwkguejpxaiilzdajlkk.supabase.co/auth/v1/callback`
4. Copier Client ID + Secret dans Supabase Dashboard → Auth → Providers → Google
5. **Enable** → ON

### 1.3 Authentication → URL Configuration

- **Site URL** : `http://localhost:3000` (dev) — sera `https://nimes-sud.catholique.fr` en prod (story 9.6)
- **Additional Redirect URLs** (autoriser `?next=` dynamique) :
  - `http://localhost:3000/auth/callback`
  - `http://localhost:3000/auth/callback?next=*`
  - `https://*.pages.dev/auth/callback`
  - `https://*.pages.dev/auth/callback?next=*`
  - `https://nimes-sud.catholique.fr/auth/callback`
  - `https://nimes-sud.catholique.fr/auth/callback?next=*`

### 1.4 Authentication → Email Templates

Localiser et customiser les templates suivants en français (FR), ton sobre,
charte Aura :

- **Magic Link** :
  - Sujet : `Votre lien de connexion — Paroisses Nîmes Sud-Ouest`
  - Corps : mention "Cliquez sur le lien ci-dessous pour vous connecter à
    l'espace communautaire des cinq paroisses." + bouton, expire dans 1 h.
- **Confirm signup** : idem, ton accueillant.
- **Change Email address** : confirme le nouvel email.

⚠ Ne JAMAIS demander de mot de passe dans ces emails — Magic Link only.

### 1.5 Optionnel — Rate limiting

- Auth → Rate Limits : laisser les valeurs par défaut Supabase (suffisantes
  pour une paroisse).

## 2. Génération des types Supabase (optionnel à ce stade)

Tant que la table `public.utilisateurs` est gérée par Payload (et non
manipulée via supabase-js), un stub `database.types.ts` suffit. Pour passer
sur les vrais types :

```bash
pnpm dlx supabase login        # interactif, génère un access token
pnpm supabase:types            # gen types via --project-id
```

## 3. Migrations

### 3.1 Payload (table `utilisateurs`)

```bash
pnpm payload:migrate          # applique 20260507_*_supabase_bridge.ts
pnpm payload:migrate:status   # vérifie
```

### 3.2 Supabase (triggers du bridge)

Le CLI Supabase a besoin d'un access token (`supabase login`). Pour
contourner et appliquer une migration SQL directement via la connexion
Postgres existante :

```bash
pnpm supabase:migrate supabase/migrations/20260507115336_auth_bridge.sql
```

### 3.3 Test E2E du bridge

```bash
pnpm supabase:test-bridge
```

Crée un user de test via Supabase Admin API, vérifie l'insert/update/delete
côté Payload, puis nettoie. Doit afficher `✅ Bridge OK`.

## 4. Seed super-admin

```bash
pnpm seed
```

Crée (ou réutilise) un user Supabase pour `SEED_ADMIN_EMAIL`, puis le
promeut `super-admin` côté Payload. Login ensuite via `/admin-login` →
Magic Link sur l'email seedé.

## 5. Login admin

1. Aller sur <http://localhost:3000/admin-login>
2. Saisir l'email super-admin
3. Cliquer "Recevoir le lien" → email envoyé par Supabase
4. Cliquer le lien → callback `/auth/callback` → cookie session posé →
   redirect `/admin` (autorisé car role super-admin)

## 6. Logout

```bash
curl -X POST http://localhost:3000/api/auth/logout -i
```

Ou via un bouton qui POST sur `/api/auth/logout`.

## 7. Validation sécurité bundle client

```bash
pnpm build
grep -ri "SERVICE_ROLE\|service_role\|sb_secret_" .next/static/  # doit être vide
```

`SUPABASE_SECRET_KEY` n'est lu que dans des modules server (route handlers,
server components, scripts node). Voir `lib/env.ts:getSupabaseSecretKey`.

## 8. Pièges connus

- `supabase.auth.getUser()` (validation JWT) **et jamais** `getSession()` pour
  vérifier l'authentification côté server.
- Routes auth (`/auth/callback`, `/api/auth/sync`, `/api/auth/logout`) DOIVENT
  rester en runtime Node.js (Payload requis). `export const runtime = 'nodejs'`.
- Le middleware racine ne charge PAS Payload (Edge incompatible) — la
  vérification fine de rôle est déléguée au server (auth strategy Payload
  + helpers `requireRole`).
- Le trigger Postgres `on_auth_user_created` est SECURITY DEFINER. Si vous
  modifiez la table `utilisateurs`, vérifiez que le trigger fonctionne
  toujours via `pnpm supabase:test-bridge`.
- L'admin Payload `/admin` est protégé par le middleware racine, qui
  redirige vers `/admin-login` (URL renommée par rapport à la spec story
  pour éviter le conflit avec `app/(payload)/admin/[[...segments]]`).
