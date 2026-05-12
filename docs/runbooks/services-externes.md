# Runbook — Services Externes

Services tiers intégrés à la plateforme Paroisse Nîmes Sud-Ouest.

---

## 1. Resend (email transactionnel)

### Provisioning

1. Créer un compte sur [resend.com](https://resend.com)
2. Aller dans **Domains** → **Add Domain**
   - Domaine prod : `nimes-sud.catholique.fr` (nécessite accès DNS diocèse — story 9.6)
   - Staging : utiliser `paroisse-nimes-sud.pages.dev` en attendant
3. Ajouter les DNS records fournis par Resend (SPF, DKIM, DMARC, Return-Path)
4. Cliquer **Verify** — attendre propagation DNS (jusqu'à 48h)
5. **API Keys** → **Create API Key** (Full access) → copier dans `RESEND_API_KEY`

### Variables d'environnement

| Variable            | Description                                    |
| ------------------- | ---------------------------------------------- |
| `RESEND_API_KEY`    | Clé API Resend (secret)                        |
| `RESEND_FROM_EMAIL` | Expéditeur : `noreply@nimes-sud.catholique.fr` |
| `RESEND_REPLY_TO`   | Reply-to : `contact@nimes-sud.catholique.fr`   |

### Test

```bash
# En dev, avec RESEND_API_KEY configurée :
curl http://localhost:3000/api/dev/test-email
```

### Troubleshooting

- **Bounce / SPF fail** : vérifier que les DNS records Resend sont bien propagés (`dig TXT mail.nimes-sud.catholique.fr`)
- **Quota dépassé** : free tier = 3 000 emails/mois. Upgrader ou limiter le digest.
- **Email en spam** : vérifier DMARC policy, activer Return-Path personnalisé dans Resend

---

## 2. Plausible Analytics

### Provisioning

1. Créer un compte sur [plausible.io](https://plausible.io) (30j gratuits)
2. **Add a new website** → domaine : `nimes-sud.catholique.fr`
3. **Goals** → créer les 5 goals :
   - `Inscription`
   - `Connexion`
   - `Inscription événement`
   - `Don clicked`
   - `Newsletter opt-in`
4. Copier le domaine dans `NEXT_PUBLIC_PLAUSIBLE_DOMAIN`

### Variables d'environnement

| Variable                         | Description                                        |
| -------------------------------- | -------------------------------------------------- |
| `NEXT_PUBLIC_PLAUSIBLE_DOMAIN`   | Domaine Plausible (ex : `nimes-sud.catholique.fr`) |
| `NEXT_PUBLIC_PLAUSIBLE_API_HOST` | `https://plausible.io` (ou self-hosted)            |

> ⚠️ Ne PAS définir `NEXT_PUBLIC_PLAUSIBLE_DOMAIN` en dev — pollue les stats.

### Auto-hébergement (option budget)

Si le budget cloud est trop élevé après la période d'essai :

```bash
# Fly.io — Plausible Community Edition (~5$/mois)
fly launch --image ghcr.io/plausible/community-edition:latest
```

Modifier `NEXT_PUBLIC_PLAUSIBLE_API_HOST` en conséquence.

### Troubleshooting

- **Pas de données** : vérifier que le script est chargé (onglet Network, chercher `script.js`)
- **Bloqué par adblocker** : normal — Plausible est parfois bloqué. Envisager un proxy en story 9.x.

---

## 3. VAPID Keys (Web Push)

### Génération (one-shot, déjà fait)

```bash
pnpm dlx web-push generate-vapid-keys
```

> ⚠️ Les clés sont générées **une seule fois**. Si elles changent, tous les abonnés push doivent se réabonner.

### Stockage

- `VAPID_PUBLIC_KEY` → GitHub Secrets + Cloudflare Pages env vars
- `VAPID_PRIVATE_KEY` → idem (jamais dans le repo)
- `VAPID_SUBJECT` → `mailto:contact@nimes-sud.catholique.fr`

### Test

```bash
curl http://localhost:3000/api/dev/test-push
# Doit retourner { ok: true, vapidConfigured: true, ... }
```

### Troubleshooting

- **Push non reçu** : vérifier que les clés correspondent entre l'abonnement client et le serveur
- **InvalidVapidKeys** : les clés doivent être en base64url (pas base64 standard)

---

## 4. Logtail / Better Stack (logs structurés)

### Provisioning

1. Créer un compte sur [betterstack.com](https://betterstack.com)
2. **Logs** → **Sources** → **Create source**
   - `paroisse-nimes-sud-prod` (type : HTTP)
   - `paroisse-nimes-sud-staging` (optionnel)
3. Copier le **Source Token** dans `LOGTAIL_TOKEN`

### Variables d'environnement

| Variable        | Description                       |
| --------------- | --------------------------------- |
| `LOGTAIL_TOKEN` | Token source Better Stack         |
| `LOGTAIL_HOST`  | `https://in.logs.betterstack.com` |

> En dev, `LOGTAIL_TOKEN` n'est pas nécessaire — les logs partent en console (pino-pretty).

### Utilisation dans le code

```typescript
import { getLogger } from '@/lib/logger'

const log = getLogger({ requestId: '...', userId: 'user-123', paroisse: 'bethleem' })
log.info({ action: 'event_created' }, 'Événement créé')
log.error({ err }, 'Erreur inattendue')
```

### Redact automatique

Les champs suivants sont automatiquement masqués dans les logs prod :
`password`, `token`, `secret`, `authorization`, `email`

### Troubleshooting

- **Logs pas dans Better Stack** : vérifier `LOGTAIL_TOKEN` et `LOGTAIL_HOST`
- **pino-pretty manquant en dev** : `pnpm add -D pino-pretty`
- **`uncaughtException: Cannot find module '.next/server/vendor-chunks/lib/worker.js'`** / `Error: the worker has exited` au premier `logger.*` en dev : vérifier que `pino`, `pino-pretty`, `pino-worker` et `thread-stream` sont bien listés dans `serverExternalPackages` de `next.config.ts` (cf. ADR-034). Si l'erreur persiste après ajout, supprimer `.next/` et relancer `pnpm dev`.
- **CloudFlare Workers** : AsyncLocalStorage nécessite le flag `nodejs_compat` dans `wrangler.toml`

---

## 5. Checklist déploiement prod

- [ ] DNS records Resend ajoutés et vérifiés
- [ ] `RESEND_API_KEY` dans GitHub Secrets et Cloudflare Pages
- [ ] `NEXT_PUBLIC_PLAUSIBLE_DOMAIN` défini en prod seulement
- [ ] Clés VAPID dans GitHub Secrets et Cloudflare Pages
- [ ] `LOGTAIL_TOKEN` dans Cloudflare Pages
- [ ] Tester `/api/dev/test-email` (uniquement en staging)
- [ ] Tester `/api/dev/test-push` (uniquement en staging)
