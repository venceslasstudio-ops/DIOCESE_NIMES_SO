# Architecture Decision Records (ADR)

## ADR-005 : Un seul device push par utilisateur en v1

**Contexte** : La story 5.1 implémente la couche subscription Web Push. La question se pose : faut-il une collection `PushSubscriptions` séparée (1 user → N devices) ou stocker la subscription directement dans le document `utilisateurs` (1 user → 1 device) ?

**Décision** : Stocker `pushSubscription` comme champ `json` sur `utilisateurs`. Un seul device par utilisateur en v1.

**Justification** :

1. **Usage majoritaire** : une majorité de paroissiens utilisent un seul device principal (téléphone PWA installée). Le cas desktop + mobile simultané est marginal.
2. **Complexité** : une collection `PushSubscriptions` séparée multiplierait :
   - La complexité des hooks `afterChange` (story 5.8) qui doivent déclencher les notifications
   - La pression sur `web-push` (story 5.2) avec envoi multi-device
   - Le risque d'incohérence (un device désabonné, un autre actif)
3. **Suffisant pour MVP** : le json `utilisateurs.pushSubscription` couvre 95 % des besoins. La migration vers 1→N est documentée ci-dessous et peut être réalisée si les analytics le justifient post-launch.

**Conséquences** :

- Lorsqu'un utilisateur s'abonne depuis un nouveau device, l'ancienne subscription est écrasée.
- Un event `push_subscription_replaced` est journalisé avec les hashes des endpoints (PII safe).

**Migration future (si nécessaire)** :

```ts
// 1. Créer collection PushSubscriptions
// 2. Migrer : pour chaque user avec pushSubscription, créer un doc PushSubscriptions
// 3. Modifier les endpoints pour upsert dans PushSubscriptions au lieu de update user
// 4. Modifier send-push.ts pour itérer sur toutes les subscriptions d'un user
```

**Date** : 2026-05-11
**Statut** : Accepté

---

## ADR-006 : Runtime Node.js pour `/api/push/send` et `/api/cron/push-cleanup`

**Contexte** : La librairie `web-push` (référence GoogleChromeLabs) nécessite `crypto.createSign('RSA-SHA256')` et le module `https` natif Node.js. Ces APIs ne sont pas disponibles dans le runtime Edge de Cloudflare Workers.

**Décision** : Configurer `export const runtime = 'nodejs'` sur les deux routes `/api/push/send` et `/api/cron/push-cleanup`. Le reste du site reste en runtime Edge.

**Justification** :

1. **Pas d'alternative edge-native viable** : les ports CF Workers de `web-push` sont abandonnés ou bogués en 2026.
2. **Coût acceptable** : cold start ~+200 ms pour une route interne appelée par hooks et cron, jamais par le navigateur directement.
3. **Compatibilité `@cloudflare/next-on-pages`** : le runtime `nodejs` par route est supporté depuis v1.13+.

**Conséquences** :

- Le build CF Pages doit être vérifié en CI (`pnpm build:cf`) pour s'assurer que la route n'empêche pas le déploiement.
- `web-push` ne doit JAMAIS être importé par un fichier qui pourrait être bundlé côté client. Le lint `no-restricted-imports` est activé sur les fichiers `'use client'`.

**Date** : 2026-05-11
**Statut** : Accepté

---

## ADR-007 : Logs structurés Pino vs collection Payload pour l'audit push

**Contexte** : La story 5.2 génère 1k-10k événements push/jour. Faut-il créer une collection Payload `PushAudit` ou utiliser des logs structurés (Pino → Logtail) ?

**Décision** : Pas de collection Payload. Utiliser des logs Pino structurés avec `op: 'push.send.*'` queryables dans Logtail.

**Justification** :

1. **Volume** : 1k-10k events/jour ne justifient pas une table DB dédiée qui ajouterait du bruit et des coûts Supabase.
2. **Observabilité** : Logtail supporte les requêtes sur champs JSON + agrégations `p95 over 7d`.
3. **Simplicité** : zéro migration, zéro schéma, zéro code de purge. Les logs expirent selon la rétention Logtail (30-90j).

**Conséquences** :

- Pas de table d'audit dans Payload / Postgres.
- Le dashboard Logtail devient la source de vérité pour le debugging push.
- Si le volume dépasse 100k/jour post-launch, réévaluer une collection dédiée.

**Date** : 2026-05-11
**Statut** : Accepté

---
