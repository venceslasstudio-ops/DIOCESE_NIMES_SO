# Runbook — Bootstrap Payload CMS + Supabase

> Provisionner une nouvelle instance Payload CMS connectée à Supabase Postgres,
> de zéro jusqu'au login admin fonctionnel.

**Story de référence :** 1.3 — Bootstrap Payload CMS v3 + adapter Postgres Supabase
**Audience :** dev principal / lead
**Durée estimée :** 30–45 minutes (dont propagation DNS Supabase)
**Prérequis :** compte Supabase, Node 20+, pnpm 9+, accès au repo.

---

## 1. Provisionner le projet Supabase

1. Aller sur <https://supabase.com/dashboard>.
2. **New project** :
   - Name : `paroisse-nimes-sud-ouest` (dev) ou `paroisse-nimes-sud-ouest-prod` (prod).
   - Region : `eu-west-3` (Paris) — proche des paroissiens et de Cloudflare EU.
   - DB password : générer fort (≥ 32 chars), stocker dans 1Password / Bitwarden.
   - Plan : Free pour le dev, **Pro recommandé en prod** (pour les sauvegardes journalières et le pooler stable).
3. Attendre ~2 minutes la fin du provisionnement.

## 2. Récupérer les chaînes de connexion

Dans **Project Settings → Database → Connection string**, copier :

| Usage                | Mode        | Port | Use case                                        |
| -------------------- | ----------- | ---- | ----------------------------------------------- |
| `Direct connection`  | session     | 5432 | Dev local, **migrations CI** (transactions DDL) |
| `Transaction pooler` | transaction | 6543 | **Runtime production** (Cloudflare Workers)     |

Format direct :

```
postgres://postgres:[YOUR-PASSWORD]@db.[PROJECT-REF].supabase.co:5432/postgres
```

Format pooler :

```
postgres://postgres.[PROJECT-REF]:[YOUR-PASSWORD]@aws-0-eu-west-3.pooler.supabase.com:6543/postgres
```

> ⚠️ **Critique** : `DATABASE_URL` en production **doit** pointer sur le pooler, sinon
> les limites de connexions Supabase (15 sur le free tier, 60 sur Pro) sont rapidement dépassées
> par le runtime Cloudflare Workers.

## 3. Générer le PAYLOAD_SECRET

```bash
openssl rand -hex 32
```

Stocker dans le password manager. **Ne jamais committer**.

## 4. Configurer `.env`

Copier `.env.example` en `.env` à la racine :

```bash
cp .env.example .env
```

Renseigner :

```env
DATABASE_URL=postgres://postgres:VOTRE_MDP@db.VOTRE_REF.supabase.co:5432/postgres
PAYLOAD_SECRET=<openssl rand -hex 32>
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

> Pour la prod (Cloudflare Pages) : configurer ces variables dans **Cloudflare Pages →
> Settings → Environment variables**, en utilisant la chaîne **pooler** pour `DATABASE_URL`.

## 5. Générer la migration initiale

```bash
pnpm payload:migrate:create initial
```

Cela crée `migrations/[timestamp]_initial.ts` à partir de la collection `Utilisateurs`.
**Committer ce fichier** (il est partie intégrante du schéma).

## 6. Appliquer la migration

```bash
pnpm payload:migrate
```

Vérifier sur **Supabase Dashboard → Table Editor** que les tables existent :

- `utilisateurs`
- `payload_preferences`
- `payload_migrations`
- `payload_locked_documents`
- `payload_locked_documents_rels`

## 7. Générer les types TypeScript

```bash
pnpm payload:generate:types
pnpm payload:generate:importmap
```

Les fichiers générés (`payload-types.ts`, `app/(payload)/admin/importMap.js`) sont
**à committer** — ils sont régénérés en pre-commit en story 1.9.

## 8. Seeder le super-admin

```bash
# Option A : password fourni
SEED_ADMIN_PASSWORD='MotDePasseFort!' pnpm seed

# Option B : password généré aléatoirement (sera imprimé une seule fois)
pnpm seed
```

Le script est **idempotent** : relancer `pnpm seed` deux fois → la 2ème fois affiche
"Super-admin déjà présent — skip".

## 9. Lancer en dev

```bash
pnpm dev
```

Ouvrir <http://localhost:3000/admin> :

- Login : `admin@nimes-sud.catholique.fr`
- Password : celui défini ou imprimé en étape 8
- ✓ Le dashboard doit afficher la collection `Utilisateurs`.

## 10. Vérifications smoke

```bash
# Healthcheck DB
curl http://localhost:3000/api/health
# → { "ok": true, "db": { "ok": true, "latencyMs": <100 } }

# Endpoint Payload REST sans auth → 401
curl -i http://localhost:3000/api/utilisateurs
# → HTTP/1.1 401 Unauthorized
```

---

## Troubleshooting

### `Error: connect ECONNREFUSED`

La DB n'est pas joignable. Vérifier :

- La chaîne dans `.env` (échappement du `[YOUR-PASSWORD]`).
- Que Supabase n'a pas mis le projet en pause (free tier après 7 jours d'inactivité).
- Le port (5432 direct, 6543 pooler).

### `error: password authentication failed for user "postgres"`

Mot de passe incorrect dans `DATABASE_URL`. Le réinitialiser dans
**Project Settings → Database → Reset password**.

### `MissingEnvVar PAYLOAD_SECRET`

La variable n'est pas chargée. Vérifier que `.env` est à la racine du projet (pas dans `app/`).

### Trop de connexions sur Supabase (`too many clients already`)

- En prod : passer sur le **pooler** (port 6543).
- En dev : redémarrer `pnpm dev` ; le pool dev est limité à 10.

### Sharp manquant en prod (Cloudflare)

Sharp ne tourne pas sur Cloudflare Workers (binaires natifs). Le runtime prod doit
désactiver les transformations Sharp côté Payload (story 1.13) et déléguer à
Supabase Storage Transformations + le loader Cloudflare Image Resizing.

---

## Rotation des secrets

Tous les 12 mois, ou immédiatement en cas de fuite :

1. Générer un nouveau `PAYLOAD_SECRET`.
2. Mettre à jour Cloudflare Pages **et** `.env` local.
3. Redéployer.
4. **Tous les utilisateurs admins seront déconnectés** — c'est attendu (les JWT existants sont invalidés).

Pour la rotation du mot de passe DB Supabase :

1. **Project Settings → Database → Reset password**.
2. Mettre à jour `DATABASE_URL` partout.
3. Redéployer.

---

## Liens utiles

- [Payload v3 — getting started](https://payloadcms.com/docs/getting-started/installation)
- [Payload — Postgres adapter](https://payloadcms.com/docs/database/postgres)
- [Supabase — Connection pooling](https://supabase.com/docs/guides/database/connecting-to-postgres#connection-pooler)
- [Cloudflare Pages — Environment variables](https://developers.cloudflare.com/pages/configuration/build-configuration/#environment-variables)
