# ADR-006 — Stockage des photos de profil

## Contexte

Story 6.1 requiert le téléversement et le stockage de photos de profil utilisateur.

## Décision

Utiliser **Supabase Storage** (déjà en place pour le projet) avec redimensionnement **Sharp** côté serveur vers WebP 512×512.

## Alternatives envisagées

- **Payload Uploads** : rejeté car les users ne sont pas des admins Payload et le stockage Supabase est déjà opérationnel pour d'autres médias.
- **Cloudflare Images** : rejeté car ajoute une dépendance et un coût supplémentaire inutile.
- **S3 direct** : rejeté car Supabase Storage fournit déjà l'équivalent avec une API plus simple.

## Conséquences

- Photos redimensionnées en WebP pour réduire le poids et garantir un format uniforme.
- Bucket `avatars` avec path `profiles/{uid}/{timestamp}.webp`.
- Rate limiting côté API pour éviter les abus.
