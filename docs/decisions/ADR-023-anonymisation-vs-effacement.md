# ADR-023 — Anonymisation des contributions vs effacement total

## Contexte

Story 6.7 (RGPD) impose la suppression des données personnelles. Cependant, les contributions publiques (annonces, commentaires) ont une valeur communautaire historique.

## Décision

**Anonymiser** les contributions publiques (garder le contenu, masquer l'identité) plutôt que de les effacer.

## Conséquences

- **Positives** : historique communautaire préservé ; pas de "trous" dans les fils de discussion.
- **Négatives** : un contenu reste visible sans attribution ; certains users pourraient préférer l'effacement total.

## Justification RGPD

Article 17 §3 : exception pour la liberté d'expression et l'intérêt légitime. L'auteur n'est plus identifiable (PII supprimées), ce qui satisfait l'esprit du droit à l'oubli.

## Alternatives rejetées

- Effacement total : perte d'historique communautaire inacceptable.
- Attribution persistante : non conforme RGPD.

## V2

Étudier une option "effacement total de mes contributions" avec acceptation explicite + avertissement communautaire.
