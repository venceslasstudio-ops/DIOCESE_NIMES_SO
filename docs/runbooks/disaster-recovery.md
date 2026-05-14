# Disaster Recovery Plan

> Référence : Story 9.5 — 5 scénarios de reprise d'activité.

## Scénario A — DB Supabase corrompue (drop accidentel, mauvaise migration)

- **Déclencheur** : Données manquantes, erreurs 500 massives, migration échouée
- **RPO** : ≤ 5 min (PITR) / ≤ 24 h (dump)
- **RTO** : 1 h (PITR) / 4 h (dump)
- **Étapes** :
  1. Stopper les écritures (mode maintenance si possible)
  2. Lancer PITR restore via Supabase Support (Option A)
  3. Si PITR indisponible → restore dump externe (Option B)
  4. Vérifier intégrité : `pnpm test:smoke`
  5. Activer bannière statut sur le site
- **Communication** : bannière statut + email aux admins
- **Post-mortem** : template dans `docs/audits/restore-tests/`

## Scénario B — Supabase Storage indisponible / supprimé

- **Déclencheur** : Assets 404, bucket supprimé, indisponibilité Storage
- **RTO** : 4 h
- **Étapes** :
  1. Vérifier statut Supabase Status Page
  2. Si suppression accidentelle → restore archive TAR via `restore-storage.ts`
  3. Fallback CDN : assets publics servis par Cloudflare CDN (cache 4 h)
  4. Ré-indexer les médias dans Payload si besoin
- **Communication** : bannière statut si dégradation > 30 min

## Scénario C — Compte Cloudflare suspendu

- **Déclencheur** : Suspension de compte, violation ToS (rare)
- **RTO** : < 30 min (DNS swap)
- **Étapes** :
  1. Le repo reste déployable sur Vercel (testé régulièrement)
  2. Changer les NS du domaine vers Vercel
  3. Redéployer via `vercel --prod`
  4. Mettre à jour les variables d'environnement
- **Communication** : DNS TTL court (300 s) pour swap rapide

## Scénario D — Fly.io Meilisearch perdu

- **Déclencheur** : Volume corrompu, app supprimée
- **RTO** : 1 h (snapshot) / 30 min (réindexation)
- **Étapes** :
  1. Option 1 : re-provisioning Fly + restore snapshot story 8.7
  2. Option 2 (plus rapide) : réindexation depuis Postgres
     ```bash
     pnpm search:reindex
     ```
  3. Vérifier healthcheck : `curl /api/cron/search-health`

## Scénario E — Compromission compte admin

- **Déclencheur** : Accès non autorisé détecté, fuite de credentials
- **RPO** : Immédiat
- **RTO** : 2 h
- **Étapes** :
  1. **Rotation immédiate** de TOUS les secrets (cf. `secret-rotation.md`)
  2. Audit complet AuditLogs
  3. Vérifier accès non autorisés dans Supabase Auth logs
  4. Si fuite de données personnelles → notification utilisateurs sous 72 h (RGPD)
  5. Forcer déconnexion de tous les users (`auth.admin.signOut`)
  6. Incident report + post-mortem

## Rôles

| Rôle                  | Responsable                   |
| --------------------- | ----------------------------- |
| Décision DR           | Lead technique (Samy)         |
| Exécution restore     | Lead technique                |
| Communication externe | Équipe diocèse                |
| Vérification          | Lead technique + contributeur |

## Post-mortem template

```
# Post-mortem — Date : YYYY-MM-DD

## Résumé
Quoi, quand, impact.

## Chronologie
- HH:MM — Détection
- HH:MM — Déclenchement DR
- HH:MM — Résolution

## Root cause

## Actions correctives
- [ ] Action 1
- [ ] Action 2

## Leçons apprises
```
