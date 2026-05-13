# Runbook — Synchronisation WordPress

## Configuration côté WordPress (pré-requis)

1. **Créer un compte dédié** sur `nimes-catholique.fr`
   - Nom : `bot-paroisses-nimes-sud`
   - Rôle : **Éditeur** (publish + edit posts)
2. **Générer un Application Password** (WP 5.6+)
   - Profil utilisateur → Application Passwords → nommer "Plateforme Paroissiale"
   - Copier le mot de passe généré (32 caractères)
3. **Créer la catégorie** `paroisses-nimes-sud` dans Articles → Catégories
4. **Transmettre les credentials** à venceslas.studio via canal sécurisé (pas par email)

## Variables d'environnement

| Variable          | Description          | Exemple                                     |
| ----------------- | -------------------- | ------------------------------------------- |
| `WP_BASE_URL`     | URL de l'API REST WP | `https://nimes-catholique.fr/wp-json/wp/v2` |
| `WP_APP_USER`     | Nom d'utilisateur WP | `bot-paroisses-nimes-sud`                   |
| `WP_APP_PASSWORD` | Application Password | `xxxx xxxx xxxx xxxx xxxx xxxx`             |

## Activation de la sync

1. Aller dans **Admin Payload → Réglages globaux**
2. Cocher **Activer la synchronisation WordPress**
3. Sélectionner **Application Password** comme mode d'auth
4. Vérifier que les credentials sont bien injectés dans l'environnement

## Que faire si WP est down 1h ?

1. Les nouvelles publications s'accumulent en `failed` (max 5 retries)
2. Le cron horaire reprend automatiquement dès que WP est de retour
3. Les backoff exponentiels s'appliquent : 1 min → 2 min → 4 min → 8 min → 16 min
4. Si max retries atteint, forcer une resync manuelle depuis la page admin ou le sidebar du doc

## Forcer une resync globale

1. **Admin Payload → Synchronisation WordPress** (`/admin/custom/wp-sync`)
2. Cliquer **Retry tous les failed**
3. Limité à 1 fois par heure (rate limit global)

## Debug d'un échec spécifique

1. Aller sur le doc dans Payload
2. Vérifier le panel **wpSynced** dans la sidebar (statut, lastError, attemptCount)
3. Consulter la collection **WpSyncQueue** (requiert super-admin)
   - Filtrer par `sourceCollection` + `sourceDocId`
   - Lire `errorMessage`, `httpStatus`, `requestPayload`
4. Vérifier les **AuditLogs** (`action: wp.sync.failure`)

## Désactiver la sync pour un document

1. Ouvrir le document dans l'admin Payload
2. Dans la sidebar **Actions WordPress**, cliquer **Désactiver la sync**
3. Le statut passe à `disabled` — le doc est exempté des retries

## Désactiver la sync globalement (kill switch)

1. **Admin Payload → Synchronisation WordPress**
2. Cliquer **Désactiver** à côté de "Sync globale"
3. Confirmation requise
4. Un AuditLog est créé automatiquement

## Health check

La page `/admin/custom/wp-sync` ping WP au chargement :

- **Vert** : WP répond (latence affichée)
- **Rouge** : WP indisponible — les nouvelles publications seront mises en file d'attente

## Authentification supportée

| Mode                 | Pré-requis                                | Sécurité                       |
| -------------------- | ----------------------------------------- | ------------------------------ |
| Application Password | WP 5.6+                                   | Recommandé                     |
| JWT                  | Plugin JWT Authentication for WP REST API | Acceptable                     |
| Basic                | Aucun                                     | Déconseillé hors HTTPS interne |

## Aide / support

- Erreur `401` → vérifier les credentials (ne pas retry automatiquement)
- Erreur `403` → vérifier le rôle WP (doit être Éditeur minimum)
- Erreur `404` sur update → le post a été supprimé côté WP ; le système le recrée automatiquement
- Timeout (10s) → WP surchargé ou indisponible ; retry cron s'en occupe
