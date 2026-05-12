# Workflow de vérification de compte

## Vue d'ensemble

Le workflow de vérification transforme la vérification d'un état flou en un **acte communautaire explicite** :

1. L'utilisateur **demande** la vérification de son compte.
2. Un modérateur **examine** la demande (contexte : paroisse, nom, comment on le connaît).
3. Le modérateur **accepte ou refuse** en 1 clic.
4. L'utilisateur est notifié et son compte est activé.

## Machine à états

```
┌─────────────┐     demande       ┌──────────────┐
│  unverified │ ────────────────► │  en_attente  │
└─────────────┘                   └──────────────┘
                                        │
                                   take (modo)
                                        ▼
                                  ┌──────────────┐
                                  │ en_traitement│
                                  └──────────────┘
                                        │
                              ┌─────────┴─────────┐
                         accept                  reject
                              ▼                   ▼
                         ┌────────┐         ┌────────┐
                         │accepte │         │refuse  │──► cooldown
                         └────────┘         └────────┘    48h / 14j
                              │
                              ▼
                       user.verifie = true
```

## Cooldowns (anti-spam)

| Situation           | Délai       | Déclencheur                        |
| ------------------- | ----------- | ---------------------------------- |
| 1 refus             | 48 h        | `decidedAt` du refus               |
| 2 refus consécutifs | 14 j        | `decidedAt` du 2e refus consécutif |
| 5 refus cumulés     | ∞ (blocage) | Nombre total de `status=refuse`    |

Les cooldowns sont implémentés **côté DB** (`canRequestVerification`) pour résister à la contournement client.

## Collections

### `verification-requests`

| Champ                | Type                    | Notes                                              |
| -------------------- | ----------------------- | -------------------------------------------------- |
| `user`               | relation → utilisateurs | **unique** — 1 demande active par user             |
| `paroisseFrequentee` | relation → paroisses    | required                                           |
| `nomComplet`         | text (≤80)              | required                                           |
| `commentOnMeConnait` | textarea (≤300)         | optionnel                                          |
| `sources`            | json                    | metadata : onboarding, profil, qr-inauguration     |
| `status`             | select                  | en_attente, en_traitement, accepte, refuse, retire |
| `traitePar`          | relation → utilisateurs | modérateur qui a traité                            |
| `motifRefus`         | textarea (≤500)         | visible user + modos                               |
| `noteModerateur`     | textarea (≤500)         | **modos uniquement** (fieldAccess)                 |
| `createdAt`          | date                    | auto                                               |
| `decidedAt`          | date                    | date d'acceptation/refus                           |

### Soft delete

Les demandes ne sont **jamais supprimées**. Le retrait utilise `status: 'retire'`.

## API Endpoints

| Endpoint                              | Méthode | Auth             | Description                                      |
| ------------------------------------- | ------- | ---------------- | ------------------------------------------------ |
| `/api/verification/me`                | GET     | user             | État de vérification + dernière demande          |
| `/api/verification/request`           | POST    | user non-vérifié | Crée une demande (cooldown DB + KV rate-limit)   |
| `/api/verification/withdraw`          | POST    | owner            | Retire une demande en cours                      |
| `/api/admin/verification/[id]/take`   | POST    | modérateur+      | Prend en charge (`en_attente` → `en_traitement`) |
| `/api/admin/verification/[id]/accept` | POST    | modérateur+      | Accepte + `user.verifie = true`                  |
| `/api/admin/verification/[id]/reject` | POST    | modérateur+      | Refuse avec motif obligatoire                    |

### Anti-self-verify

Les endpoints `accept` et `reject` vérifient `actorId !== request.user` pour empêcher un modérateur de traiter sa propre demande.

## Notifications & emails

| Événement            | In-app                     | Email                                |
| -------------------- | -------------------------- | ------------------------------------ |
| Demande créée        | user : "Demande envoyée"   | user : confirmation + modos : alerte |
| Take (en traitement) | user : "En cours d'examen" | —                                    |
| Accepté              | user : "Bienvenue !"       | user : `verification-accepted`       |
| Refusé               | user : "Refusé" + motif    | user : `verification-rejected`       |

## Intégration modération (dashboard)

Le dashboard `/admin/moderation` compte désormais les **demandes actives** (`verification-requests` en attente / en traitement) plutôt que les utilisateurs non vérifiés bruts.

Les comptes sans demande mais `verifie=false` apparaissent dans un compteur secondaire (`comptesInactifs`) pour l'audit.

## Sécurité

- **RBAC** : accept/reject réservés modérateurs+.
- **Audit log** : toutes les transitions de statut sont journalisées (`audit-logs`).
- **Cooldown DB-side** : `canRequestVerification` interroge l'historique complet.
- **Rate-limit KV** : 2 demandes / 24h (defense-in-depth).
- **CSRF** : origin check via Next.js App Router.

## Performance

- LCP page `/parametres/verification` ≤ 1.3 s (SSR + cache 30s).
- Bundle ≤ 10 kB gzip (composants légers, pas de lib externe).
- API p95 ≤ 150 ms (requêtes simples sur indexes DB).
