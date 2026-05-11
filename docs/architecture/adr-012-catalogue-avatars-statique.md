# ADR-012 — Catalogue d'avatars saints : fichier TypeScript statique vs collection Payload

**Date :** 2026-05-11
**Statut :** Accepté
**Contexte :** Story 6.2 — galerie d'avatars saints

## Décision

Le catalogue de saints est un fichier TypeScript statique (`lib/avatars/saints-catalog.ts`)
versionné dans le dépôt, et **pas** une collection Payload CMS.

## Raisons

### Performance

32 entrées représentent ~6 kB gzip inline dans le bundle server. Aucun aller-retour DB
pour afficher la grille — la page galerie est entièrement SSR-cachable (1 an `immutable`).

### Versioning et traçabilité

Chaque ajout ou modification passe par une PR GitHub avec review humaine (branch protection
story 1.13). Aucune suppression accidentelle via l'interface admin Payload n'est possible.

### Stabilité des slugs

Un slug dans Payload pourrait être supprimé ou modifié par un admin, laissant des utilisateurs
avec un `photoSaintSlug` invalide stocké en DB. Le fichier statique garantit que les slugs
ne disparaissent jamais sans migration explicite.

### Cache CDN

La grille SSR est cachable 1 an (`s-maxage=31536000, immutable`) car le catalogue est
versionné (ses changements provoquent un redéploiement qui invalide le cache).

## Tradeoffs

**Inconvénient :** Ajouter un saint nécessite une PR et un redéploiement (~5 min).
**Acceptable :** Les ajouts sont rares (estimation 1-2/an) et la qualité éditoriale
(vérification licence, alt text, slug stable) justifie une review humaine.

## Alternatives rejetées

- **Collection Payload** : admin peut supprimer des saints en prod, slugs instables,
  query DB supplémentaire pour chaque affichage.
- **Fichier JSON** : moins de type safety, pas d'auto-complétion IDE, validation runtime.
