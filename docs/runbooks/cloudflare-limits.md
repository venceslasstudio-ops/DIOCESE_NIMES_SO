# Cloudflare Pages — Limites & contournements

> Inventaire des contraintes Cloudflare Workers/Pages qui impactent l'archi de cette webapp.

## 1. `nodejs_compat` obligatoire

Payload + `pg` requièrent une partie des APIs Node (Buffer, crypto, streams). Sans le flag, le build CF échoue.

**Configuré dans :** `wrangler.toml` (`compatibility_flags = ["nodejs_compat"]`).

## 2. Pool DB max = 1 en runtime Workers

Un Worker n'a pas de mémoire persistante entre requêtes : maintenir un pool de plus d'une connexion ne sert à rien et **épuise rapidement les slots Postgres**. Côté Supabase, les Workers se connectent au **transaction pooler** (port 6543).

**Configuré dans :** [`payload.config.ts`](../../payload.config.ts) :

```ts
db: postgresAdapter({
  pool: {
    connectionString: env.DATABASE_URL,
    max: env.NODE_ENV === 'production' ? 1 : 10,
  },
})
```

## 3. Sharp ne fonctionne pas sur Workers

Le binaire natif de Sharp (libvips) n'est pas disponible sur l'edge. Trois conséquences :

- **Build only** : Sharp s'exécute pendant `next build` pour préparer les assets statiques (logos, OG images générées par `next/og`, etc.). C'est OK.
- **Runtime médias utilisateurs** : utiliser **Supabase Image Transformations** (resize, crop, format auto via query params sur `/storage/v1/render/image/...`).
- **Payload admin** : Payload utilise Sharp pour générer les variants au upload. Comme l'admin tourne en runtime Workers, **les variants ne sont pas générés** ; on s'appuie sur Supabase pour le redimensionnement à la volée. C'est documenté dans la story 1.8.

## 4. Bundle size soft limit ~1 MB

Cloudflare Workers ont une limite douce de 1 MB de JS gzippé (10 MB pour les comptes payants au-dessus du tier gratuit). Au-delà, les cold starts deviennent visibles.

**Audit régulier :**

```bash
pnpm build:analyze
# ouvre le rapport bundle-analyzer.html
```

**Stratégies si dépassement :**

- Dynamic imports pour les écrans rarement visités (admin, paramètres, etc.)
- `next/dynamic` avec `ssr: false` pour les composants client-only lourds
- Auditer les dépendances Payload (le client admin peut être lourd)
- Garder le richtext Lexical minimaliste (n'activer que les features utilisées)

## 5. Pas de Cron Triggers natifs sur Pages

Les Cloudflare Workers Cron Triggers ne sont disponibles que sur les **Workers standalone**, pas sur Pages. Solution : un Worker séparé `crons/` qui ping des endpoints HTTP du site principal.

**Configuré dans :** [`crons/wrangler.toml`](../../crons/wrangler.toml) — déployé via `wrangler deploy --config crons/wrangler.toml`.

## 6. Pas de WebSockets sortants depuis Pages Functions

Pour Supabase Realtime côté client, on utilise **toujours le browser** (`@supabase/supabase-js` côté client). Pas de subscription Realtime initiée depuis le runtime Pages.

## 7. Limites I/O par requête

- CPU time max : 30 s (paid) / 10 ms (free) — la free tier est très restrictive
- Memory : 128 MB par isolate
- Outgoing fetches : pas de limite hard, mais subrequests comptent (limite à 50 pour le free tier)

## 8. Variables d'environnement vs secrets

| Type      | Visible dans logs ? | Ajout                                       |
| --------- | ------------------- | ------------------------------------------- |
| Variables | oui                 | Dashboard → Settings → Env vars (plain)     |
| Secrets   | non                 | Dashboard → Settings → Env vars (encrypted) |

⚠️ Toujours marquer **encrypted** pour les credentials. Une fois encrypted, leur valeur est **définitivement masquée** côté dashboard ; pour modifier, il faut supprimer + recréer.

## 9. Fichiers statiques

Les fichiers dans `public/` sont servis par Cloudflare CDN, **pas par les Workers**. Cache headers gérés via `next.config.ts` (`headers()`).

## 10. Logs

Les `console.log` dans le runtime Workers sont envoyés à Cloudflare Logs (visibles via le dashboard ou `wrangler pages deployment tail`). Pas de retention long terme — pour ça, on backbones vers Logtail (story 1.16).
