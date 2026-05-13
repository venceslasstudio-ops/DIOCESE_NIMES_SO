# Setup base de données — Guide complet

Ce projet utilise **deux systèmes de migration distincts** qui doivent être exécutés dans l'ordre.

## Pourquoi deux systèmes ?

| Système          | Outil                   | Tables                                                                                                                    | Quand l'exécuter                                     |
| ---------------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| **Payload CMS**  | `pnpm payload:migrate`  | Collections gérées par Payload (annonces, paroisses, utilisateurs, homelies, intentions, moderation-tickets, audit-logs…) | À chaque nouvelle migration Payload                  |
| **Supabase SQL** | `pnpm supabase db push` | Tables Supabase natives (annonce_reactions, annonce_commentaires, auth bridge) + index composites                         | À chaque nouveau fichier dans `supabase/migrations/` |

> **Important :** Ne jamais modifier les tables Payload directement via le SQL Editor Supabase. Toujours passer par `pnpm payload:migrate:create` puis `pnpm payload:migrate`.

---

## Setup complet d'un nouvel environnement

### Prérequis

```bash
# Variables d'environnement requises dans .env
DATABASE_URL=postgresql://postgres.pwkguejpxaiilzdajlkk:PASSWORD@aws-1-eu-west-3.pooler.supabase.com:5432/postgres
NEXT_PUBLIC_SUPABASE_URL=https://pwkguejpxaiilzdajlkk.supabase.co
SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
SUPABASE_SECRET_KEY=sb_secret_...
PAYLOAD_SECRET=...
```

### Étape 1 — Migrations Payload

```bash
pnpm payload:migrate
```

Crée et met à jour toutes les tables gérées par Payload CMS. Idempotent — peut être relancé sans danger.

### Étape 2 — Migrations Supabase SQL

```bash
pnpm supabase db push
# ou, si la CLI Supabase n'est pas installée :
# Appliquer manuellement les fichiers dans supabase/migrations/ via le SQL Editor Supabase
```

Applique les tables natives Supabase (réactions, commentaires, auth bridge) et les index composites.

### Étape 3 — Vérification

```bash
# Vérifier que toutes les migrations sont appliquées
pnpm payload:migrate:status

# Vérifier les tables Supabase (facultatif)
# psql $DATABASE_URL -c "\dt"
```

---

## Fichiers de migration

### Migrations Payload (`migrations/`)

| Fichier                     | Contenu                         |
| --------------------------- | ------------------------------- |
| `*_annonces.*`              | Collection Annonces + Lexical   |
| `*_moderation_tickets.*`    | Collection ModerationTickets    |
| `*_badword_list.*`          | Collection BadwordList (global) |
| `*_homelies_collection.*`   | Collection Homelies             |
| `*_intentions_priere_col.*` | Collection IntentionsPriere     |

### Migrations Supabase SQL (`supabase/migrations/`)

| Fichier                                  | Contenu                                                                        |
| ---------------------------------------- | ------------------------------------------------------------------------------ |
| `*_auth_bridge.sql`                      | Table `utilisateurs` Supabase Auth + triggers                                  |
| `*_annonce_reactions.sql`                | Table `annonce_reactions` (Realtime)                                           |
| `*_annonce_commentaires.sql`             | Table `annonce_commentaires` (Realtime, RLS, soft delete)                      |
| `*_moderation_tickets_composite_idx.sql` | Index composite `(signale_par_id, target_id)` pour la query anti-doublon 24h   |
| `scripts/migrations/messagerie.sql`      | Tables `conversations` et `messages` (Realtime, RLS, soft delete) — Story 4.10 |

---

## Créer une nouvelle migration

### Migration Payload (nouvelle collection ou champ)

```bash
# 1. Modifier la collection dans collections/
# 2. Générer la migration
pnpm payload:migrate:create

# 3. Vérifier le fichier généré dans migrations/
# 4. Appliquer
pnpm payload:migrate

# 5. Régénérer les types TypeScript
pnpm payload:generate:types
```

### Migration Supabase SQL (table native ou index)

Créer manuellement un fichier `supabase/migrations/YYYYMMDD_description.sql` et l'appliquer via `pnpm supabase db push`.

> Documenter toute nouvelle migration Supabase SQL dans ce fichier.

### Migration messagerie (Story 4.10)

La migration `scripts/migrations/messagerie.sql` utilise des FK sur `auth.users(id)` et ne peut PAS être appliquée via `supabase db push`. Utiliser l'une des méthodes suivantes :

1. **SQL Editor Supabase** (recommandé en dev) :
   - Supabase Dashboard → SQL Editor → coller le contenu de `scripts/migrations/messagerie.sql` → Run

2. **psql via Session Pooler** :

   ```bash
   DATABASE_URL=postgresql://postgres.<ref>:<password>@aws-1-eu-west-3.pooler.supabase.com:5432/postgres psql -f scripts/migrations/messagerie.sql
   ```

3. Vérifier dans Supabase Dashboard :
   - **Table Editor** : `conversations` et `messages` apparaissent
   - **Authentication → Policies** : RLS activée avec les 6 politiques
   - **Database → Replication** : `REPLICA IDENTITY FULL` + tables dans `supabase_realtime`

---

## Rollback

### Rollback Payload

```bash
pnpm payload:migrate:down
```

> **Attention :** Tester le rollback en environnement de dev avant de l'exécuter en production. Les fichiers `*_down` des migrations Payload Epic 2 n'ont pas été testés individuellement.

### Rollback Supabase SQL

Exécuter manuellement le `-- DOWN :` commenté dans chaque fichier de migration SQL.

---

## Buckets Supabase Storage

### `feuilles-paroissiales` (story 8.2)

Création manuelle dans le dashboard Supabase :

1. **Storage → Buckets → New bucket**
   - Name : `feuilles-paroissiales`
   - Public : **ON** (lecture publique, pas de signed URL)
   - File size limit : 5 MB
   - Allowed MIME types : `application/pdf`

2. **Policies** (RLS) :
   - `Allow public read access` : `SELECT` pour `anon` sur tout le bucket.
   - `Allow service_role write` : `INSERT`, `UPDATE`, `DELETE` pour `service_role` uniquement.

3. **Vérification** :
   ```bash
   curl -I "https://pwkguejpxaiilzdajlkk.supabase.co/storage/v1/object/public/feuilles-paroissiales/feuilles/bethleem/2024-W02.pdf"
   # Doit retourner 200 (après première génération) ou 404 (avant première génération)
   ```

> **Ne PAS** rendre le bucket privé + signed URLs : cela casse le cache CDN et complexifie inutilement l'architecture.

---

## Environnements CI / GitHub Actions

Pour les pipelines CI qui nécessitent la DB :

1. Utiliser `DATABASE_URL_MIGRATE` pointant vers le **Session Pooler** Supabase (port 5432, user `postgres.pwkguejpxaiilzdajlkk`) — supporte les DDL transactions.
2. Exécuter les deux étapes de migration dans cet ordre :
   ```bash
   pnpm payload:migrate
   pnpm supabase db push --db-url "$DATABASE_URL_MIGRATE"
   ```
3. Ne jamais utiliser la connexion directe (`db.pwkguejpxaiilzdajlkk.supabase.co:5432`) en CI — IPv6 only.

---

_Mis à jour : 2026-05-08 (Story 2-A)_
