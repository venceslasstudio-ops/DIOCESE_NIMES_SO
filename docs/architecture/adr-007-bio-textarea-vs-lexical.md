# ADR-007 : Éditeur de bio — textarea simple vs Lexical

## Contexte

La page profil permet aux utilisateurs de rédiger une bio courte. Il fallait choisir entre un éditeur riche (Lexical) et une textarea simple avec support markdown léger.

## Option A : Lexical (éditeur riche)

- **Pro** : WYSIWYG, formatage visuel immédiat, extensible
- **Con** : Bundle +150 kB, complexité d'intégration, risque de contenu malformé, courbe d'apprentissage UX

## Option B : textarea + markdown léger

- **Pro** : Bundle minimal, familiarité (GitHub, Slack), nettoyage HTML trivial avec `sanitize-html`, accessible nativement
- **Con** : pas de preview temps réel, moins « visuel »

## Décision

Option B (textarea simple) avec :

- Limite 500 caractères
- Markdown supporté : `**gras**`, `*italique*`, `[lien](url)`
- Conversion en HTML safe via `marked` côté serveur + `sanitize-html`
- Compteur de caractères avec alerte visuelle > 480 caractères

## Conséquences

- Pas de dépendance Lexical dans le bundle client
- La sanitization reste le seul mécanisme de sécurité nécessaire
- Les utilisateurs peuvent copier/coller du texte sans risque de formatage caché
