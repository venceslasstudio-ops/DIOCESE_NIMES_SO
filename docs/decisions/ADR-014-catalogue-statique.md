# ADR-014 — Catalogue d'avatars saints statique (TypeScript)

## Contexte

La story 6.2 requiert un catalogue d'illustrations de saints utilisables comme avatars de profil. Deux architectures étaient envisageables :

1. **Collection Payload CMS** — chaque saint est un document modifiable par l'admin.
2. **Fichier TypeScript statique** — le catalogue est versionné dans Git, inline dans le bundle.

## Décision

Nous choisissons le **catalogue statique TypeScript** (`lib/avatars/saints-catalog.ts`).

## Conséquences

### Positives

- **Performance zéro-latence** : pas de requête base de données pour afficher la grille (32 entrées → ~6 kB gzip inline).
- **Cache CDN infini** : la page SSR est cachable 1 an (immutable + versionnée via le slug).
- **Stabilité** : un slug ne disparaît jamais par accident (pas de DELETE admin accidentel).
- **Traçabilité Git** : chaque modification passe en review GitHub (curation, licences, alt text).
- **Simplicité opérationnelle** : pas de migration de schéma, pas de backup spécifique.

### Négatives

- **Ajout d'un saint = PR + déploiement**. Acceptable car ces ajouts sont rares (~1–2/an).
- **Pas d'édition par l'admin**. Le contenu éditorial est figé ; seuls les développeurs peuvent modifier le catalogue.
- **Bundle légèrement plus gros** que si on fetchait à la demande (mais 6 kB gzip est négligeable face au coût d'un fetch réseau).

## Alternatives rejetées

### Collection Payload CMS

- Coût runtime : requête DB ou cache Redis pour 32 entrées figées.
- Risque admin : suppression accidentelle d'un slug casserait les profils utilisateurs.
- Complexité : schéma, permissions, UI admin, migrations.

### JSON statique servi par l'API

- Nécessite un fetch client ou server, ajoutant de la latence.
- Moins typé que TypeScript (pas de vérification compile-time des slugs).

## Références

- `lib/avatars/saints-catalog.ts`
- `docs/architecture/saints-catalog.md`
- Story 6.2 (Galerie avatars saints)
