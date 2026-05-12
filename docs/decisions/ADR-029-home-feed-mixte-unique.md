# ADR-029 — Feed mixte unique sur la home (annonces + événements + homélies)

## Contexte

Story 7.1 réécrit la page d'accueil. La question structurante était : **trois sections séparées** (annonces / événements / homélies) ou **un seul feed mixte chronologique** ?

## Décision

**Un seul feed mixte unique**, intercalé chronologiquement, avec filtre par type (`?type=annonces|evenements|homelies|tout`).

## Justification

### Densité d'information

Un paroissien actif consulte la home pour savoir "quoi de neuf cette semaine ?". Séparer en 3 onglets force 3 clics et 3 context switches. Le feed mixte présente l'information la plus récente en premier, quelle que soit sa nature.

### Parcours utilisateur

- **Anonyme / visiteur occasionnel** : veut comprendre la vie de la paroisse en un coup d'œil → feed mixte = scanning vertical naturel.
- **Paroissien actif** : veut savoir s'il y a une homélie nouvelle, une annonce urgente, ou un événement ce week-end → le filtre par type suffit pour zoomer.
- **Contributeur** : publie annonces et événements → veut voir l'impact de ses publications dans le flux commun.

### Contradictions écartées

| Option rejetée                                              | Raison                                                                        |
| ----------------------------------------------------------- | ----------------------------------------------------------------------------- |
| 3 onglets séparés (comme la home actuelle)                  | Fragmentation, augmentation du CLS au switch, plus de requêtes DB             |
| 2 colonnes desktop (annonces à gauche, événements à droite) | Mobile = impasse (1 colonne), et l'asymétrie crée une hiérarchie artificielle |
| Carousel horizontal                                         | A11Y pauvre (lecteur d'écran, clavier), masque du contenu, INP dégradé        |

### Trade-offs acceptés

- **Moins de spécialisation visuelle** : un événement et une annonce ont la même forme de card dans le feed. Contre-mesure : `EventTeaserCard` et `HomelyTeaserCard` ont des layouts distincts (date colorée à gauche, image audio, etc.).
- **Invalidation de cache plus large** : revalidate d'une annonce invalide tout le feed. Acceptable car le volume est faible (< 100 items/semaine) et l'invalidation est rapide.

## Conséquences

- **Helper unique** : `lib/home/get-home-feed.ts` centralise la logique de merge + tri + pagination.
- **Cursor unique** : un seul type de cursor (`{ date, id }`) pour les 3 collections, simplifiant le load-more côté client.
- **Tests unitaires unifiés** : `lib/home/get-home-feed.test.ts` couvre le merge et la pagination.
- **Documentation unique** : `docs/architecture/home-page.md` documente la règle d'intercalage.
