# Runbook — Déploiement staging rapide (Cloudflare Workers + OpenNext)

> Objectif : avoir une URL `*.workers.dev` stable pour tester depuis iPhone réel, sans engager le domaine `nimes-sud.catholique.fr`, et continuer le dev en live — chaque push sur `main` redéploie automatiquement.

---

## Architecture choisie

Le projet déploie sur **Cloudflare Workers** (pas Pages) via **`@opennextjs/cloudflare`**.

Pourquoi ? `@cloudflare/next-on-pages` (Pages) exige `runtime = 'edge'` sur toutes les routes, ce qui est incompatible avec Payload v3 (qui nécessite Node : pg, sharp, pino, etc.). `@opennextjs/cloudflare` (Workers + `nodejs_compat`) supporte le runtime Node nativement. C'est la voie officielle CF moderne pour Next.js.

Fichiers clés :

- [wrangler.jsonc](../../wrangler.jsonc) — config Worker (bindings, assets, vars publiques)
- [open-next.config.ts](../../open-next.config.ts) — config OpenNext (cache strategy)
- [package.json](../../package.json) — scripts `build:cf` / `preview:cf` / `deploy:cf`
- [.env.cloudflare.staging](../../.env.cloudflare.staging) — vars + secrets à coller dans le dashboard (gitignored)

---

## TL;DR — checklist samy

> Toutes les actions sont dans le dashboard CF, sauf la connexion Git qui se fait à la fin.

### 1. Créer le namespace KV (rate limiter)

CF Dashboard → **Storage & Databases** → **KV** → **Create namespace**

- Nom : `RATE_LIMIT_KV`
- Copier l'**ID** retourné (format `abc123...`)

### 2. Créer le Worker

CF Dashboard → **Workers & Pages** → **Create** → **Import a repository** (Workers Builds)

- Repository : ton GitHub `paroisse-nimes-sud-ouest`
- Branche : `main`
- Worker name : `paroisse-nimes-sud-ouest` (doit matcher [wrangler.jsonc](../../wrangler.jsonc))
- Build command : `pnpm install --frozen-lockfile && pnpm build:cf`
- Deploy command : `pnpm deploy:cf` (ou laisser vide si Workers Builds utilise wrangler par défaut)
- Root directory : `/`
- Build output : `.open-next` (auto-détecté par OpenNext)

### 3. Coller les bindings dans Settings du Worker

**Settings → Bindings :**

| Type         | Variable name           | Value                                            |
| ------------ | ----------------------- | ------------------------------------------------ |
| KV namespace | `RATE_LIMIT_KV`         | Sélectionner celui créé à l'étape 1              |
| Assets       | `ASSETS`                | Auto (créé par OpenNext, ne pas toucher)         |
| Service      | `WORKER_SELF_REFERENCE` | Sélectionner `paroisse-nimes-sud-ouest` lui-même |

> Le binding `IMAGES` est aussi déclaré dans [wrangler.jsonc](../../wrangler.jsonc), il s'auto-active.

### 4. Coller les variables et secrets

**Settings → Variables and Secrets :**

Ouvrir [.env.cloudflare.staging](../../.env.cloudflare.staging) (fichier local non commité) et coller bloc par bloc :

- Bloc 1 (Plaintext) — déjà dans `wrangler.jsonc` mais peut être surchargé ici
- Blocs 2 à 6 (Secret) — **toujours en type "Secret"** pour chiffrement
- Bloc 7 — optionnel, à ajouter quand prêt

### 5. Lancer le premier déploiement

Workers Builds détecte le push sur `main` et déclenche un build automatiquement. Sinon, déclencher manuellement via le bouton **Deploy** dans le dashboard.

Temps attendu : **5–8 minutes** (compile Next + bundle OpenNext + upload assets + déploiement).

URL après deploy : `https://paroisse-nimes-sud-ouest.<account-subdomain>.workers.dev`

### 6. Premier smoke

Ouvrir l'URL sur iPhone Safari et vérifier :

- [ ] La page se charge sans erreur 500
- [ ] La nouvelle icône orange/dove apparaît dans l'onglet Safari
- [ ] La pop-up "Installer Paroisse Nîmes Sud-Ouest" apparaît au bout d'~1 s
- [ ] [https://...workers.dev/robots.txt](robots-check) retourne `User-agent: *\nDisallow: /\n`
- [ ] `view-source:` contient `<meta name="robots" content="noindex,nofollow">`
- [ ] [/api/health](api-health) répond `{ ok: true }` en JSON
- [ ] [/admin](admin-check) affiche le login Payload (pas d'erreur 500)
- [ ] Ajout à l'écran d'accueil → icône visible, app s'ouvre en standalone

---

## Garde-fous anti-indexation (déjà en place)

Tant que `NEXT_PUBLIC_ENVIRONMENT=staging` :

1. La route [app/robots.txt/route.ts](../../app/robots.txt/route.ts) retourne `Disallow: /` + header `X-Robots-Tag: noindex, nofollow`
2. Le layout [app/(frontend)/layout.tsx](<../../app/(frontend)/layout.tsx>) injecte `<meta name="robots" content="noindex,nofollow">` dans le `<head>` via `generateMetadata`
3. Pas de DNS custom branché → URL `*.workers.dev` (sans valeur SEO)

Au launch officiel : passer `NEXT_PUBLIC_ENVIRONMENT=production`, brancher le DNS custom — le robots autorise l'indexation automatiquement.

---

## Workflow dev → push → redeploy

```bash
git add .
git commit -m "feat: nouveau bidule"
git push origin main

# Workers Builds détecte le push, build (~5-8 min), déploie
# URL stable mise à jour : https://paroisse-nimes-sud-ouest.<sub>.workers.dev
```

Suivre un build en cours : Dashboard → Worker → **Deployments** → cliquer sur le déploiement actif → logs en temps réel.

---

## Si le build échoue

| Symptôme dans les logs CF                                          | Cause                                                           | Fix                                                    |
| ------------------------------------------------------------------ | --------------------------------------------------------------- | ------------------------------------------------------ |
| `Variables d'environnement invalides ou manquantes : DATABASE_URL` | env var manquante côté Worker                                   | ajouter dans Settings → Variables and Secrets          |
| `ZodError: ... PAYLOAD_SECRET ...`                                 | secret < 32 chars                                               | regen via `openssl rand -hex 32`                       |
| `Failed to compile` / `Module not found`                           | dep manquante ou ref à un module Edge-only/Node-only mal placée | reproduire localement avec `pnpm build:cf`             |
| Worker size > 10 MB                                                | bundle trop gros, Workers limite 1 MB gratuit / 10 MB payant    | analyser via `wrangler deploy --dry-run --outdir=tmp/` |
| `Hyperdrive recommended`                                           | pg via TCP, latence élevée                                      | optionnel à terme, pas bloquant                        |

Reproduire localement :

```bash
pnpm build:cf   # build OpenNext
pnpm preview:cf # serveur local dans le runtime Workers via wrangler
pnpm deploy:cf  # deploy manuel (utilise CF_API_TOKEN env var)
```

---

## Bascule vers domaine custom (plus tard)

Quand prêt pour le launch officiel :

1. CF Dashboard → Worker → **Settings → Domains & Routes** → **Add Custom Domain** → `nimes-sud.catholique.fr`
2. CF gère le DNS automatiquement si la zone est sur Cloudflare ; sinon, suivre les instructions CNAME
3. Mettre à jour les vars : `NEXT_PUBLIC_ENVIRONMENT=production`, `NEXT_PUBLIC_SITE_URL=https://nimes-sud.catholique.fr`
4. Le `robots.txt` commence à autoriser l'indexation
5. Suivre la procédure complète dans [production-deploy.md](production-deploy.md)

---

## Bindings non encore activés (TODO post-staging)

- **R2 bucket pour cache incrémental** — utile si on a beaucoup de pages SSG, sinon le cache mémoire du Worker suffit
- **D1 / KV pour tag cache** — Next.js revalidation par tag, optionnel
- **Crons** — définis dans l'ancien [wrangler.toml.pages-legacy.bak](../../wrangler.toml.pages-legacy.bak) mais à réactiver dans `wrangler.jsonc` quand on aura testé que le worker runtime tient les jobs (digest, backups, sync WordPress)
- **Hyperdrive** pour Postgres — réduit la latence pg via pooling Workers, à considérer si on observe des temps de réponse > 500 ms

---

## Ressources

- [OpenNext Cloudflare docs](https://opennext.js.org/cloudflare)
- [Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/)
- [Wrangler config](https://developers.cloudflare.com/workers/wrangler/configuration/)
- [preview-deployment.md](preview-deployment.md) — workflow PR (legacy next-on-pages)
- [production-deploy.md](production-deploy.md) — bascule v1.0.0
