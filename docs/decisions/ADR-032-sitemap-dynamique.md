# ADR-032 : Sitemap dynamique server-side vs build-time

## Contexte

Le contenu du site (annonces, homélies, événements) est modifié quotidiennement par les contributeurs. Un sitemap statique build-time serait obsolète dès la première publication après le déploiement.

## Décision

Génération **dynamique server-side** à chaque requête, avec **cache CDN 1h + SWR 24h**.

## Rationale

- **Freshness** : Google crawl le sitemap ~quotidiennement ; on est à jour à l'heure près.
- **Pas de redéploiement** : une annonce publiée est dans le sitemap sans CI/CD.
- **Performance** : `unstable_cache` 30 min côté Next.js + CDN Cloudflare absorbe le trafic.
- **Taille** : Avec < 1 000 URLs, le volume XML est négligeable (< 100 kB).

## Alternatives rejetées

- `next-sitemap` au build : forcerait un redéploiement à chaque nouvelle annonce.
- Génération cron batch : complexité inutile pour notre volume.

## Conséquences

- Nécessite une DB accessible à chaque requête (Payload + Supabase).
- Implique des hooks `revalidateTag` pour invalider le cache à la publication.
- Les environnements preview retournent un index vide pour éviter l'indexation.
