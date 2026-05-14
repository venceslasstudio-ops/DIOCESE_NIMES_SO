# ADR-054 — Stratégie backup multi-tier (Supabase PITR + dumps GitHub Actions chiffrés)

## Contexte

La plateforme Paroisse Nîmes Sud-Ouest repose sur Supabase (PostgreSQL + Storage + Auth), Fly.io (Meilisearch) et Cloudflare (CDN + Workers). Nous avons besoin d'une stratégie de sauvegarde couvrant :

- PostgreSQL (données métier Payload + Auth)
- Supabase Storage (médias paroissiaux)
- Auth users (métadonnées + emails)
- Meilisearch index (dérivé mais coûteux à reconstruire)

## Décision

**Multi-tier** : chaque composant a une stratégie adaptée à ses contraintes techniques.

| Composant   | Outil             | Runtime                             |
| ----------- | ----------------- | ----------------------------------- |
| PostgreSQL  | `pg_dump` + GPG   | GitHub Actions (Linux runner)       |
| Storage     | TAR + GPG         | Cloudflare Workers cron             |
| Auth        | JSON paginé + GPG | Cloudflare Workers cron             |
| Meilisearch | Snapshot API      | Cloudflare Workers cron (story 8.7) |

## Pourquoi GitHub Actions pour pg_dump ?

- Workers V8 isolé : pas de binaire `pg_dump`, pas d'exec système.
- GitHub Actions runner Linux : `apt-get install postgresql-client-17`, gpg natif, 30 min timeout.
- Coût : ~30 min/mois (1 min/jour) — inclus dans le plan gratuit (2000 min/mois).

## Pourquoi pas AWS S3 SDK ?

- Bundle size : `@aws-sdk/client-s3` ajoute ~500 KB+ au bundle Workers.
- Supabase JS client suffit : `supabase.storage.from().upload()` utilise fetch natif.
- Pas besoin de features S3 avancées (multipart, versioning).

## Chiffrement

**GPG RSA 4096** (paire dédiée `backup@nimes-sud.fr`) :

- Publique : commitée dans le repo → utilisable par Workers et GitHub Actions.
- Privée : scellée dans 1Password équipe, jamais déployée.
- Compatible openpgp.js dans Workers (Web Crypto sous-jacent).

Alternatives écartées :

- AES-256 maison : non standard, gestion clés fragile.
- Age : excellent mais moins mature dans l'écosystème.

## Conséquences

- **Positives** : RPO ≤ 24 h, RTO ≤ 4 h, chiffrement standard, coût nul.
- **Négatives** : Dépendance à GitHub Actions pour Postgres (si GitHub down, pas de dump quotidien — mais PITR Supabase reste disponible).
- **Risque** : GPG passphrase dans 1Password = single point of failure si 1Password indisponible (mitigé par 2 admins avec accès).

## Références

- Story 9.5
- Supabase PITR docs
- openpgp.js Workers compatibility
