# ADR-057 — Stratégie de redirections vieux WordPress diocèse

## Statut

Accepté (story 9.6)

## Contexte

Le diocèse de Nîmes dispose d'un site WordPress existant (`nimes-catholique.fr`) qui hébergeait historiquement des pages relatives aux paroisses de Nîmes Sud-Ouest. À la bascule vers la nouvelle plateforme, deux stratégies étaient possibles :

1. **Table de mapping précise** : chaque ancienne URL WordPress est redirigée vers son équivalent sur `nimes-sud.catholique.fr`.
2. **Catch-all** : toute URL contenant `nimes-sud` (ou un pattern similaire) est redirigée vers la racine ou une page d'accueil paroissiale.

## Décision

Nous retenons la **table de mapping précise** dès que les URLs sont fournies par l'administrateur diocèse. À défaut, aucune redirection WordPress n'est activée à T0 (table vide).

## Justification

- **Préservation du PageRank** : une redirection 301 page-à-page transfère l'autorité SEO de l'ancienne URL vers la nouvelle. Un catch-all vers la racine dilue cette autorité.
- **Expérience utilisateur** : un visiteur suivant un lien ancien (bulletin paroissial, email, réseau social) arrive directement sur le contenu équivalent, pas sur une page d'accueil générique.
- **Maintenabilité** : le fichier `public/_redirects` de Cloudflare Pages est facilement éditable. Chaque ligne est documentée et traçable.
- **Sécurité** : un catch-all trop large risque de capturer des URLs qui n'appartiennent pas au scope paroissial.

## Implémentation

- Les redirections sont stockées dans `public/_redirects` (Cloudflare Pages).
- Chaque entrée a le format : `/<ancien-chemin-wp> <nouveau-chemin> 301`.
- La table est initialement vide avec un commentaire explicite : `# Mapping WordPress — à compléter sur demande du diocèse`.

## Inconvénients acceptés

- **Dépendance au diocèse** : la table ne peut être peuplée que si l'administrateur fournit la liste des URLs migrées.
- **Effort de maintenance** : chaque nouvelle page migrée nécessite une mise à jour du fichier `_redirects` et un redéploiement.

## Conséquences

- `public/_redirects` contient une section dédiée aux redirections WordPress.
- Si le diocèse ne fournit pas de liste à T0, le site est lancé sans ces redirections. L'absence de mapping n'est pas bloquante.
- Un audit de liens internes (`scripts/audit/broken-links.ts`) vérifie post-bascule qu'aucun lien interne ne pointe vers une 404.

## Références

- Story 9.6 — Redirections canoniques (AC-5).
- `public/_redirects`
- `docs/runbooks/domain-setup.md`
