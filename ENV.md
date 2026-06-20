# ENV.md — Variables d'environnement

Toutes les variables sont validées par Zod dans [`lib/env.ts`](lib/env.ts).
Ne jamais lire `process.env.*` directement dans le code — passer par `getEnv()`.

Copier `.env.example` en `.env.local` et remplir les valeurs marquées `CHANGE_ME`.

---

## Database (Supabase PostgreSQL)

### `DATABASE_URL`

| Propriété | Valeur                                       |
| --------- | -------------------------------------------- |
| Type      | `string` (URI PostgreSQL)                    |
| Requis    | **Oui**                                      |
| Usage     | Payload CMS — connexion à la base de données |

**Description :** URL de connexion PostgreSQL pointant vers Supabase.
En développement et CI : utiliser le **Session Pooler** (port 5432).
En production Vercel : utiliser le **Transaction Pooler** (port 6543).

**Comment l'obtenir :**

1. Supabase Dashboard → Project Settings → Database → "Shared Pooler"
2. Sélectionner "Session mode" (port 5432) pour dev/CI
3. Copier l'URI, remplacer `[YOUR-PASSWORD]` par votre mot de passe Supabase

**Exemple :**

```
DATABASE_URL=postgresql://postgres.VOTRE_PROJECT_REF:VOTRE_MOT_DE_PASSE@aws-1-eu-west-3.pooler.supabase.com:5432/postgres
```

---

### `DATABASE_URL_MIGRATE` _(optionnel)_

| Propriété | Valeur                                    |
| --------- | ----------------------------------------- |
| Type      | `string` (URI PostgreSQL)                 |
| Requis    | Non                                       |
| Usage     | Migrations CI sur réseaux IPv6 uniquement |

**Description :** Connexion directe (IPv6 only) à la base Supabase.
À n'utiliser que si votre environnement CI supporte IPv6.

---

## Payload CMS

### `PAYLOAD_SECRET`

| Propriété | Valeur                                 |
| --------- | -------------------------------------- |
| Type      | `string` (min 32 caractères)           |
| Requis    | **Oui**                                |
| Usage     | Chiffrement JWT Payload, cookies admin |

**Description :** Secret de chiffrement Payload. Ne jamais le partager.

**Comment l'obtenir :** `openssl rand -hex 32`

**Exemple :**

```
PAYLOAD_SECRET=a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6a7b8c9d0e1f2a3b4c5d6a7b8c9d0e1f2
```

---

## Site

### `NEXT_PUBLIC_SITE_URL`

| Propriété | Valeur                                           |
| --------- | ------------------------------------------------ |
| Type      | `string` (URL)                                   |
| Requis    | **Oui**                                          |
| Usage     | CORS, OG tags, emails transactionnels, redirects |

**Exemple dev :**

```
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

**Exemple prod :**

```
NEXT_PUBLIC_SITE_URL=https://nimes-sud.catholique.fr
```

---

## Supabase Auth & API

### `SUPABASE_URL`

| Propriété | Valeur                  |
| --------- | ----------------------- |
| Type      | `string` (URL)          |
| Requis    | **Oui**                 |
| Usage     | Client Supabase serveur |

**Comment l'obtenir :** Supabase Dashboard → Project Settings → API → Project URL

**Exemple :**

```
SUPABASE_URL=https://pwkguejpxaiilzdajlkk.supabase.co
```

---

### `SUPABASE_PUBLISHABLE_KEY`

| Propriété | Valeur                                                      |
| --------- | ----------------------------------------------------------- |
| Type      | `string` (format `sb_publishable_*`)                        |
| Requis    | **Oui**                                                     |
| Usage     | Client Supabase côté serveur (remplace l'ancien `anon` key) |

**Comment l'obtenir :** Supabase Dashboard → Project Settings → API → "Publishable key"

**Exemple :**

```
SUPABASE_PUBLISHABLE_KEY=sb_publishable_xxxxxxxxxxxxxxxxxxxx
```

> Compat ancien format : `SUPABASE_ANON_KEY=eyJ...` est toujours accepté en fallback.

---

### `SUPABASE_SECRET_KEY`

| Propriété | Valeur                                                                 |
| --------- | ---------------------------------------------------------------------- |
| Type      | `string` (format `sb_secret_*`)                                        |
| Requis    | **Oui**                                                                |
| Usage     | Client Supabase côté serveur uniquement — **JAMAIS exposée au client** |

**Comment l'obtenir :** Supabase Dashboard → Project Settings → API → "Secret key"

> Compat ancien format : `SUPABASE_SERVICE_ROLE_KEY=eyJ...` est accepté en fallback.

---

### `NEXT_PUBLIC_SUPABASE_URL`

| Propriété | Valeur                       |
| --------- | ---------------------------- |
| Type      | `string` (URL)               |
| Requis    | **Oui** (client browser)     |
| Usage     | Client Supabase côté browser |

Même valeur que `SUPABASE_URL`.

---

### `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

| Propriété | Valeur                       |
| --------- | ---------------------------- |
| Type      | `string`                     |
| Requis    | **Oui** (client browser)     |
| Usage     | Client Supabase côté browser |

Même valeur que `SUPABASE_PUBLISHABLE_KEY`.

---

### `SUPABASE_PROJECT_REF` _(optionnel)_

| Propriété | Valeur                                                  |
| --------- | ------------------------------------------------------- |
| Type      | `string`                                                |
| Requis    | Non                                                     |
| Usage     | `pnpm supabase:types` — génération des types TypeScript |

**Exemple :**

```
SUPABASE_PROJECT_REF=pwkguejpxaiilzdajlkk
```

---

## Storage S3 (Supabase Storage)

### `SUPABASE_STORAGE_ENDPOINT`

| Propriété | Valeur                                       |
| --------- | -------------------------------------------- |
| Type      | `string` (URL)                               |
| Requis    | **Oui**                                      |
| Usage     | Payload adapter S3 — endpoint uploads médias |

**Comment l'obtenir :** Supabase Dashboard → Project Settings → Storage → S3 Connection

**Exemple :**

```
SUPABASE_STORAGE_ENDPOINT=https://pwkguejpxaiilzdajlkk.supabase.co/storage/v1/s3
```

---

### `S3_ACCESS_KEY_ID`

| Propriété | Valeur                               |
| --------- | ------------------------------------ |
| Type      | `string`                             |
| Requis    | **Oui**                              |
| Usage     | Authentification S3 Supabase Storage |

**Comment l'obtenir :** Supabase Dashboard → Project Settings → Storage → S3 Access Keys → "New access key"

---

### `S3_SECRET_ACCESS_KEY`

| Propriété | Valeur                               |
| --------- | ------------------------------------ |
| Type      | `string` (secret)                    |
| Requis    | **Oui**                              |
| Usage     | Authentification S3 Supabase Storage |

Générée en même temps que `S3_ACCESS_KEY_ID`.

---

### `S3_BUCKET_MEDIAS`

| Propriété | Valeur                                                  |
| --------- | ------------------------------------------------------- |
| Type      | `string`                                                |
| Requis    | **Oui**                                                 |
| Usage     | Nom du bucket Supabase Storage pour les uploads Payload |
| Défaut    | `medias`                                                |

---

### `S3_REGION`

| Propriété | Valeur                                |
| --------- | ------------------------------------- |
| Type      | `string`                              |
| Requis    | **Oui**                               |
| Usage     | Région AWS du bucket Supabase Storage |
| Défaut    | `eu-west-3`                           |

---

## Seed Bootstrap

### `SEED_ADMIN_EMAIL` _(optionnel)_

| Propriété | Valeur                                    |
| --------- | ----------------------------------------- |
| Type      | `string` (email)                          |
| Requis    | Non                                       |
| Usage     | Email du super-admin créé par `pnpm seed` |

Si non défini, le script utilise `admin@diocese-nimes-so.fr` comme email par défaut.

---

### `SEED_ADMIN_PASSWORD` _(optionnel)_

| Propriété | Valeur                                       |
| --------- | -------------------------------------------- |
| Type      | `string` (min 8 chars)                       |
| Requis    | Non                                          |
| Usage     | Password du super-admin créé par `pnpm seed` |

Si non défini, le seed génère un mot de passe aléatoire et l'affiche une seule fois dans le terminal — **notez-le immédiatement**.

---

## Resend (email transactionnel)

### `RESEND_API_KEY`

| Propriété | Valeur                                        |
| --------- | --------------------------------------------- |
| Type      | `string` (format `re_*`)                      |
| Requis    | **Oui** (en prod)                             |
| Usage     | Envoi d'emails transactionnels et newsletters |

**Comment l'obtenir :** [resend.com](https://resend.com) → Dashboard → API Keys → Create API Key

**Exemple :**

```
RESEND_API_KEY=re_xxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

---

### `RESEND_FROM_EMAIL`

| Propriété | Valeur                |
| --------- | --------------------- |
| Type      | `string` (email)      |
| Requis    | **Oui** (en prod)     |
| Usage     | Expéditeur des emails |

**Exemple :**

```
RESEND_FROM_EMAIL=noreply@nimes-sud.catholique.fr
```

---

### `RESEND_REPLY_TO`

| Propriété | Valeur                              |
| --------- | ----------------------------------- |
| Type      | `string` (email)                    |
| Requis    | Non                                 |
| Usage     | Reply-to des emails transactionnels |

---

## Plausible (analytics)

### `NEXT_PUBLIC_PLAUSIBLE_DOMAIN` _(optionnel)_

| Propriété | Valeur                          |
| --------- | ------------------------------- |
| Type      | `string` (domaine)              |
| Requis    | Non — ne pas activer en dev     |
| Usage     | Analytics cookie-less Plausible |

**Exemple :**

```
NEXT_PUBLIC_PLAUSIBLE_DOMAIN=nimes-sud.catholique.fr
```

---

### `NEXT_PUBLIC_PLAUSIBLE_API_HOST` _(optionnel)_

| Propriété | Valeur                                              |
| --------- | --------------------------------------------------- |
| Type      | `string` (URL)                                      |
| Requis    | Non                                                 |
| Défaut    | `https://plausible.io`                              |
| Usage     | Host Plausible (override pour instance self-hosted) |

---

## VAPID (Web Push)

### `VAPID_PUBLIC_KEY`

| Propriété | Valeur                                                              |
| --------- | ------------------------------------------------------------------- |
| Type      | `string` (clé publique VAPID base64)                                |
| Requis    | **Oui** (pour les notifications push)                               |
| Usage     | Identifiant public du serveur push (injecté dans le service worker) |

**Comment l'obtenir :** `pnpm dlx web-push generate-vapid-keys`

---

### `VAPID_PRIVATE_KEY`

| Propriété | Valeur                                |
| --------- | ------------------------------------- |
| Type      | `string` (clé privée VAPID base64)    |
| Requis    | **Oui** (pour les notifications push) |
| Usage     | Signature des requêtes push serveur   |

**Ne jamais committer — stocker dans le gestionnaire de mots de passe.**

---

### `VAPID_SUBJECT`

| Propriété | Valeur                                                  |
| --------- | ------------------------------------------------------- |
| Type      | `string` (mailto: ou URL)                               |
| Requis    | **Oui**                                                 |
| Usage     | Contact du serveur push (requis par le protocole VAPID) |

**Exemple :**

```
VAPID_SUBJECT=mailto:contact@nimes-sud.catholique.fr
```

---

## Logtail / Better Stack (logs structurés)

### `LOGTAIL_TOKEN`

| Propriété | Valeur                                           |
| --------- | ------------------------------------------------ |
| Type      | `string`                                         |
| Requis    | **Oui** (en prod)                                |
| Usage     | Envoi des logs structurés vers Better Stack Logs |

**Comment l'obtenir :** [Better Stack](https://betterstack.com) → Sources → "paroisse-nimes-sud-prod" → Source Token

---

### `LOGTAIL_HOST` _(optionnel)_

| Propriété | Valeur                            |
| --------- | --------------------------------- |
| Type      | `string` (URL)                    |
| Requis    | Non                               |
| Défaut    | `https://in.logs.betterstack.com` |
| Usage     | Override de l'endpoint Logtail    |

---

## Meilisearch _(futur — Epic 8)_

Variables à provisionner lors de l'Epic 8 (search). Non utilisées actuellement.

| Variable                             | Description                                    |
| ------------------------------------ | ---------------------------------------------- |
| `MEILISEARCH_HOST`                   | URL de l'instance Meilisearch (ex. sur Fly.io) |
| `MEILISEARCH_API_KEY`                | Clé API admin Meilisearch                      |
| `NEXT_PUBLIC_MEILISEARCH_SEARCH_KEY` | Clé de recherche publique (lecture seule)      |

---

## Cloudflare _(obsolète — ancien déploiement Pages)_

> ⚠️ Le déploiement est désormais sur **Vercel** (cf. ADR-067). Les variables
> ci-dessous concernaient le pipeline Cloudflare Pages abandonné et ne sont plus
> requises pour le déploiement. Le worker `crons/` (déclencheur des `/api/cron/*`)
> reste lui sur Cloudflare et garde ses propres secrets. À nettoyer avec les
> workflows CI legacy (`build:cf`, `preview.yml`, `production.yml`…).

| Variable                | Description                            | Obtention                                      |
| ----------------------- | -------------------------------------- | ---------------------------------------------- |
| `CLOUDFLARE_API_TOKEN`  | _(legacy)_ Token API déploiement Pages | Cloudflare Dashboard → My Profile → API Tokens |
| `CLOUDFLARE_ACCOUNT_ID` | _(legacy)_ ID du compte Cloudflare     | Cloudflare Dashboard → right sidebar           |

Ces variables sont injectées dans GitHub Actions Secrets — ne pas les mettre dans `.env.local`.

---

## Sentry _(futur — Epic 9)_

Variables à provisionner lors de l'Epic 9 (hardening). Non utilisées actuellement.

| Variable                 | Description                                              |
| ------------------------ | -------------------------------------------------------- |
| `NEXT_PUBLIC_SENTRY_DSN` | DSN du projet Sentry frontend                            |
| `SENTRY_AUTH_TOKEN`      | Token d'auth Sentry pour les source maps (CI uniquement) |
| `SENTRY_ORG`             | Slug de l'organisation Sentry                            |
| `SENTRY_PROJECT`         | Slug du projet Sentry                                    |
