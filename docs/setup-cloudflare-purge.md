# Setup — Cloudflare CDN Purge

Ce document explique comment créer le token API Cloudflare nécessaire à la purge automatique du cache CDN lors de la régénération d'une feuille paroissiale (story 8.3).

## Prérequis

- Accès au dashboard Cloudflare du domaine `nimes-sud.catholique.fr`
- Permission de créer des API tokens

## Étape 1 — Récupérer le Zone ID

1. Connectez-vous au [Cloudflare Dashboard](https://dash.cloudflare.com)
2. Sélectionnez le domaine `nimes-sud.catholique.fr`
3. Dans la barre latérale droite (aperçu du domaine), copiez la valeur **Zone ID**
4. Stockez-la dans l'env var `CLOUDFLARE_ZONE_ID`

## Étape 2 — Créer un API Token (scope minimal)

1. Allez dans **Mon profil** → **API Tokens** → **Créer un token**
2. Modèle personnalisé :
   - **Nom** : `Purge Cache — Feuille Paroissiale`
   - **Permissions** :
     - Zone → Cache Purge → Purge
   - **Zone Resources** :
     - Include → Specific zone → `nimes-sud.catholique.fr`
3. Cliquez **Continuer pour récapitulatif** puis **Créer un token**
4. Copiez le token immédiatement (affiché une seule fois)
5. Stockez-le dans l'env var `CLOUDFLARE_PURGE_TOKEN`

## Étape 3 — Déployer les variables d'environnement

### Cloudflare Pages (production + preview)

1. Allez dans **Pages** → `paroisse-nimes-sud-ouest` → **Settings** → **Environment variables**
2. Ajoutez :
   - `CLOUDFLARE_ZONE_ID` = valeur de l'étape 1
   - `CLOUDFLARE_PURGE_TOKEN` = valeur de l'étape 2
3. Répétez pour les environnements **Production** et **Preview**

### Local / dev

Ajoutez dans `.env.local` :

```env
CLOUDFLARE_ZONE_ID=votre-zone-id
CLOUDFLARE_PURGE_TOKEN=votre-token
```

## Étape 4 — Vérifier le fonctionnement

1. Déclenchez une régénération manuelle depuis l'admin Payload (`/admin` → Feuilles → ou via l'API admin)
2. Consultez les logs : vous devriez voir `feuille.purge.cloudflare.success` ou `feuille.purge.cloudflare.skipped_no_credentials`
3. Si le token est invalide : log `feuille.purge.cloudflare.http_error` avec le status HTTP Cloudflare

## Sécurité

- Le token a le **scope minimal** (Cache Purge uniquement). Il ne peut pas lire/modifier les DNS, les règles de pare-feu, etc.
- Ne jamais commiter le token dans le repo (il est dans `.env.local`, `.gitignore` protège).
- Si le token est compromis, révoquez-le immédiatement depuis le dashboard Cloudflare et recréez-en un.

## Dépannage

| Symptôme                         | Cause probable                              | Solution                                              |
| -------------------------------- | ------------------------------------------- | ----------------------------------------------------- |
| `Missing Cloudflare credentials` | Variables non définies                      | Vérifier `.env.local` ou dashboard CF Pages           |
| `HTTP 403`                       | Token invalide ou permissions insuffisantes | Vérifier le token et les permissions zone             |
| `HTTP 400`                       | Zone ID invalide                            | Copier le Zone ID depuis l'aperçu du domaine          |
| Purge skipped en dev             | C'est normal                                | Le purge n'est pas bloquant ; en dev il est optionnel |

## Références

- [Cloudflare API docs — Purge](https://developers.cloudflare.com/api/operations/zones-purge_cache)
- `lib/cdn/purge-cloudflare.ts`
- `lib/feuille-paroissiale/regenerate.ts` (wiring)
