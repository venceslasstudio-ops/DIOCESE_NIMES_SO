# Architecture — Synchronisation des campagnes de donations

## Vue d'ensemble

Le système récupère périodiquement les campagnes de donations depuis une source diocésaine, les met en cache dans Payload CMS, et les affiche sur la page `/dons`.

```
┌─────────────────┐     fetch      ┌──────────────────┐
│  Source externe │◄───────────────│  Provider        │
│  (API / HTML)   │                │  (api / scraping)│
└─────────────────┘                └────────┬─────────┘
                                            │
                                            ▼
                                   ┌──────────────────┐
                                   │  Sync Service    │
                                   │  diff C/U/D      │
                                   └────────┬─────────┘
                                            │
                                            ▼
                                   ┌──────────────────┐
                                   │  Cache Payload   │
                                   │  campagnes-      │
                                   │  donations-cache │
                                   └────────┬─────────┘
                                            │
                                            ▼
                                   ┌──────────────────┐
                                   │  Page /dons      │
                                   │  CampagnesDiocese│
                                   │  Grid            │
                                   └──────────────────┘
```

## Composants

### 1. Provider (`lib/dons/providers/`)

| Fichier                | Rôle                                                                    |
| ---------------------- | ----------------------------------------------------------------------- |
| `provider.ts`          | Interface `CampagnesProvider` + type `CampagneSource`                   |
| `api-provider.ts`      | Fetch JSON + validation Zod stricte                                     |
| `scraping-provider.ts` | Parse HTML avec `linkedom`, sélecteurs CSS fallback                     |
| `noop-provider.ts`     | Retourne `[]` (désactivation)                                           |
| `get-provider.ts`      | Factory choisissant le provider selon `DIOCESE_CAMPAGNES_PROVIDER_MODE` |

Le mode est contrôlé par les variables d'environnement :

- `DIOCESE_CAMPAGNES_PROVIDER_MODE` = `api` | `scraping` | `noop`
- `DIOCESE_CAMPAGNES_API_URL`
- `DIOCESE_CAMPAGNES_SCRAPING_URL`

### 2. Sync Service (`lib/dons/sync-campagnes.ts`)

**Logique de diff :**

1. Fetch les campagnes actives depuis le provider.
2. Charger les campagnes existantes dans le cache (statut = `active`).
3. Pour chaque campagne source :
   - Si `externalId` inconnu → **create** dans le cache.
   - Si `externalId` connu et données différentes → **update**.
4. Les campagnes du cache absentes de la source passent à **statut = `terminee`**.

**Sécurité :**

- `sanitizeHtml` avec `allowedTags: []` sur tous les champs texte.
- `isUrlWhitelisted` : seules les URLs `donnons-gard-catholique.fr` et `nimes-catholique.fr` sont acceptées.
- `AuditLog` créé à chaque sync (action = `donations.campagnes.synced`).

**Dégradation :**

- Si le provider échoue (timeout, 5xx) → le cache n'est pas modifié.
- La page `/dons` continue d'afficher les campagnes en cache.

### 3. Cache Collection (`collections/CampagnesDonationsCache.ts`)

| Champ             | Type                      | Description                             |
| ----------------- | ------------------------- | --------------------------------------- |
| `externalId`      | `text` (required, unique) | ID côté source                          |
| `titre`           | `text` (required)         | Titre de la campagne                    |
| `slug`            | `text` (required)         | Slug URL-friendly                       |
| `resume`          | `textarea`                | Description courte (280 caractères max) |
| `urlOfficielle`   | `text` (required)         | Lien vers la plateforme de dons         |
| `imageUrl`        | `text`                    | Image de la campagne                    |
| `montantCible`    | `number`                  | Objectif de collecte                    |
| `montantCollecte` | `number`                  | Montant déjà collecté                   |
| `dateDebut`       | `date`                    | Date de début                           |
| `dateFin`         | `date`                    | Date de fin                             |
| `categorie`       | `select`                  | denier, urgence, mission, projet, autre |
| `priorite`        | `number`                  | Ordre d'affichage (décroissant)         |
| `statut`          | `select`                  | active, terminee                        |
| `lastFetchedAt`   | `date`                    | Timestamp de dernière sync              |

### 4. Triggers

**Cron automatique** (`app/api/cron/campagnes-sync/route.ts`)

- Déclenché toutes les heures à HH:13 (config `wrangler.toml`).
- Authentifié par `CRON_INTERNAL_TOKEN` (header `Authorization: Bearer <token>`).
- Retourne `{ sourceMode, fetched, created, updated, deactivated, errors }`.

**Trigger manuel** (`app/api/admin/campagnes/sync/route.ts`)

- Accessible aux rôles `super-admin` et `pretre`.
- Rate-limit : 1 requête / 5 minutes par IP (via Cloudflare KV).
- Audit log avec `action: 'donations.campagnes.sync.manual'`.

**Admin UI** (`app/(frontend)/admin/custom/campagnes/page.tsx`)

- Liste des campagnes en cache.
- Bouton "Forcer la synchronisation".
- Bouton "Désactiver" par campagne.

### 5. Affichage (`components/dons/campagnes-diocese-grid.tsx`)

- Grille responsive (1-3 colonnes).
- Carte par campagne avec image, titre, résumé, barre de progression (si montants), CTA.
- Badge de fraîcheur basé sur `lastFetchedAt` :
  - `< 24h` → vert (frais)
  - `24-72h` → orange (vieux)
  - `> 72h` → rouge (stale)
- Catégories avec couleur et libellé explicite.
- Liens externes avec `rel="noopener noreferrer"` et `target="_blank"`.

## Variables d'environnement

| Variable                          | Description                 | Obligatoire          |
| --------------------------------- | --------------------------- | -------------------- |
| `DIOCESE_CAMPAGNES_PROVIDER_MODE` | `api`, `scraping` ou `noop` | Non (défaut: `noop`) |
| `DIOCESE_CAMPAGNES_API_URL`       | URL endpoint JSON           | Si mode = `api`      |
| `DIOCESE_CAMPAGNES_SCRAPING_URL`  | URL page HTML à scraper     | Si mode = `scraping` |
| `CRON_INTERNAL_TOKEN`             | Auth cron                   | Oui                  |

## Runbook opérationnel

### Forcer une synchronisation manuelle

1. Se connecter en tant que `super-admin` ou `pretre`.
2. Aller sur `/admin/custom/campagnes`.
3. Cliquer sur "Forcer la synchronisation".
4. Vérifier le badge de résultat.

### Désactiver une campagne

1. Sur `/admin/custom/campagnes`, trouver la campagne.
2. Cliquer "Désactiver".
3. La campagne passe en statut `terminee` et disparaît de `/dons`.

### Vérifier la santé du provider

```bash
curl -s https://votre-site.fr/api/admin/campagnes/health
```

(Endpoint à ajouter si besoin — actuellement `healthCheck()` est dispo sur le provider directement.)

### Diagnostiquer un sync en échec

1. Vérifier les logs (action = `donations.campagnes.synced`).
2. Vérifier les `AuditLogs` dans Payload admin.
3. Tester le provider directement :
   ```ts
   import { getProvider } from '@/lib/dons/providers/get-provider'
   const p = getProvider()
   console.log(await p.healthCheck())
   console.log((await p.fetchActiveCampagnes()).length)
   ```

### Changer de mode (API → scraping → noop)

1. Modifier `DIOCESE_CAMPAGNES_PROVIDER_MODE` dans l'environnement.
2. Redémarrer le worker.
3. Si mode = `noop`, aucune campagne ne sera synchronisée ; le cache reste inchangé.

## Tests

| Suite       | Fichier                                                   | Couverture                                     |
| ----------- | --------------------------------------------------------- | ---------------------------------------------- |
| Unit        | `tests/unit/lib/dons/providers/noop-provider.test.ts`     | Provider noop                                  |
| Unit        | `tests/unit/lib/dons/providers/api-provider.test.ts`      | Fetch JSON, retry, validation Zod, healthCheck |
| Unit        | `tests/unit/lib/dons/providers/scraping-provider.test.ts` | Parse HTML v1/v2, broken HTML, User-Agent      |
| Unit        | `tests/unit/lib/dons/sync-campagnes.test.ts`              | Diff C/U/D, whitelist, audit log, noop bypass  |
| Integration | `tests/integration/campagnes-sync-cron.test.ts`           | Auth cron, statut 200/401, noop                |

## Sécurité

- **Sanitisation** : `sanitizeHtml` avec aucune balise autorisée sur `titre`, `resume`.
- **Whitelist URL** : `isUrlWhitelisted` vérifie le hostname avant stockage.
- **User-Agent** : `ParoissesNimesSudBot/1.0` identifié avec lien vers `/about-bot`.
- **Rate limit** : Cloudflare KV sur le trigger manuel (1/5min/IP).
- **Auth** : Bearer token pour cron, session utilisateur + rôle pour admin.
- **Audit** : Payload `AuditLogs` trace chaque sync (cron + manuel).
