# ADR-026 — Pourquoi 3 warnings = auto-suspension 24h

## Contexte

Le dashboard de modération (story 6.8) introduit un système d'avertissements progressifs. Il fallait choisir :

- Le seuil de warnings avant suspension.
- La durée de suspension.
- Qui peut lever la suspension.

## Décision

- **Seuil** : 3 warnings.
- **Durée** : 24 heures.
- **Levée** : super-admin uniquement.

## Alternatives considérées

| Option                | Avantage             | Inconvénient                              |
| --------------------- | -------------------- | ----------------------------------------- |
| 2 warnings            | Réaction plus rapide | Trop punitif, marge d'erreur faible       |
| 5 warnings            | Plus tolérant        | Laisse trop de contenu nuisible visible   |
| 1h de suspension      | Légère               | Pas dissuasive                            |
| 7 jours de suspension | Dissuasive           | Pénalise trop fortement une erreur isolée |
| Auto-levée après 24h  | Sans intervention    | Permet de contourner le système           |
| Modérateur peut lever | Réactif              | Risque d'abus / favoritisme               |

## Justification

- **3 warnings** : suffisant pour détecter un pattern (erreur isolée vs. comportement répété), pas trop pour laisser du contenu nuisible en ligne.
- **24h** : pénalité significative sans exclure définitivement un membre de la communauté.
- **Levée super-admin** : crée une friction intentionnelle qui empêche les levées abusives et garantit un regard humain.

## Conséquences

- Le code doit incrémenter `warningsCount` et vérifier le seuil à chaque warning.
- Un email automatique est envoyé à l'utilisateur.
- L'audit log enregistre le warning et la suspension.
- Le frontend doit afficher un bandeau "compte suspendu" si `suspendedUntil` est actif.
