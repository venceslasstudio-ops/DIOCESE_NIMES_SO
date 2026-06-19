# Inventaire des rate limits

> Document produit par story 9.4

| Route                              | Méthode | Auth ? | Bucket KV                    | Limite | Fenêtre |
| ---------------------------------- | ------- | ------ | ---------------------------- | ------ | ------- |
| `/api/intentions-priere`           | POST    | non    | `rl_intentions_<ip>`         | 5      | 1 h     |
| `/api/csp-report`                  | POST    | non    | `rl_csp_<ip>`                | 60     | 1 min   |
| `/api/auth/login` (Supabase relay) | POST    | non    | `rl_login_<ip>+<email>`      | 5      | 15 min  |
| `/api/auth/signup`                 | POST    | non    | `rl_signup_<ip>`             | 3      | 1 h     |
| `/api/push/subscribe`              | POST    | oui    | `rl_push_sub_<userId>`       | 10     | 1 h     |
| `/api/newsletter/subscribe`        | POST    | non    | `rl_news_<ip>+<email>`       | 3      | 1 h     |
| `/api/contact`                     | POST    | non    | `rl_contact_<ip>`            | 3      | 1 h     |
| `/api/moderation/signaler`         | POST    | oui    | `rl_report_<userId>`         | 10     | 24 h    |
| `/api/annonces`                    | POST    | oui    | `rl_annonce_create_<userId>` | 5      | 24 h    |
| `/api/messagerie/envoyer`          | POST    | oui    | `rl_msg_<userId>`            | 60     | 1 min   |

## Implémentation

- Tous les rate limits passent par `checkKVRateLimit()` dans `lib/rate-limit/kv.ts`.
- Le store réel est **Upstash Redis (REST)**, résolu par `lib/kv/store.ts` à partir
  de `UPSTASH_REDIS_REST_URL` / `_TOKEN` (ou les alias Vercel KV `KV_REST_API_*`).
  Compteur à fenêtre fixe atomique (`INCR` + `EXPIRE`), Edge-safe (utilisé par le
  middleware), zéro dépendance npm (appel direct à l'API REST via `fetch`).
- **Dégradation gracieuse (fail-open)** : sans store configuré (dev local, store
  non provisionné) OU en cas de panne réseau du store, la requête est autorisée.
  On ne bloque jamais un usager légitime à cause d'une panne du rate limiter.
- **Interdit** : `new Map()` en production pour le rate-limiting — Vercel comme
  Cloudflare sont stateless, chaque requête peut frapper une instance différente.

> ⚠️ **Activation en production** : le rate limiting reste **inactif** tant que le
> store Upstash n'est pas provisionné côté Vercel. Voir
> [`docs/ops/vercel-hardening-checklist.md`](../ops/vercel-hardening-checklist.md).

## Vérification CI

```bash
grep -r "new Map()" lib/rate-limit/   # doit retourner 0 résultat
```
