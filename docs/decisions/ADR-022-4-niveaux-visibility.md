# ADR-022 — 4 niveaux de visibilité de profil

## Statut

Accepté — story 6.6

## Contexte

Les utilisateurs ont des besoins très différents en termes de visibilité dans une communauté paroissiale :

- Un prêtre ou responsable EAP veut être trouvable sur Google (`public`).
- Un membre actif veut être visible par les autres membres vérifiés (`verifies`).
- Un parent d'enfant catéchisé veut se limiter à sa paroisse (`paroisse`).
- Une personne en situation sensible (fuite conjugale, protection judiciaire) veut rester invisible (`private`).

## Décision

Quatre niveaux de visibilité, avec défaut `paroisse`.

| Niveau     | Qui voit le profil ?                              | Cas d'usage typique                                |
| ---------- | ------------------------------------------------- | -------------------------------------------------- |
| `private`  | Personne (sauf soi, modérateurs, super-admins)    | Personne en situation sensible, retrait temporaire |
| `paroisse` | Membres vérifiés de la même paroisse principale   | Membre standard qui veut rester dans sa communauté |
| `verifies` | Tous les utilisateurs vérifiés (toutes paroisses) | Membre actif du diocèse, bénévole inter-paroisses  |
| `public`   | Tout le monde (référencement Google)              | Prêtre, responsable EAP, porte-parole              |

## Rationale

### Pourquoi pas simplement "public / privé" ?

Un binaire est trop grossier pour une communauté paroissiale. Un binaire force un choix entre "tout le monde" et "personne" — alors que la plupart des membres veulent "mon groupe proche". Résultat : soit on rend tout public (fuite de données), soit on rend tout privé (communauté figée).

### Pourquoi `paroisse` par défaut ?

- La paroisse est l'unité de confiance de base dans ce projet.
- Un utilisateur qui s'inscrit et choisit sa paroisse s'attend naturellement à ce que les membres de cette paroisse le voient.
- C'est le choix le plus safe : ni trop ouvert (public), ni trop fermé (private), ni trop large (verifies).

### Pourquoi pas `searchableInDirectory: true` par défaut ?

L'annuaire des membres est une fonctionnalité V2 qui n'est pas encore livrée. Mettre `true` par défaut aujourd'hui créerait des attentes et potentiellement des inquiétudes. Opt-in explicite quand V2 sortira.

## Conséquences

- La matrice de permission `canSeeProfile` a 4 colonnes + 1 colonne modérateur → 5 cas à tester (fait en story 6.6).
- Le feed d'annonces et la page `/equipe` doivent appeler `canSeeProfile` pour chaque auteur affiché.
- La page profil public (story 7.9) doit afficher `<meta robots="noindex,nofollow">` sauf si `public`.
