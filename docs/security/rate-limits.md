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

- Tous les rate limits utilisent `lib/rate-limit/kv.ts` (Cloudflare KV binding `RATE_LIMIT_KV`).
- En développement (pas de contexte CF) : graceful degradation (allow all).
- **Interdit** : `new Map()` en production pour le rate-limiting (stateless Cloudflare Pages).

## Vérification CI

```bash
grep -r "new Map()" lib/rate-limit/
# doit retourner 0 résultat
```
