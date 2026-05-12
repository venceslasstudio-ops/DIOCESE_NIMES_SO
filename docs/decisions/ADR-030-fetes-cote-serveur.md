# ADR-030 : Calcul des fêtes liturgiques côté serveur

## Contexte

Story 7.2 nécessite de détecter automatiquement les messes spéciales (Pâques, premier vendredi, vigile pascale, etc.) pour afficher le bon label sur le bloc "Prochaine messe".

## Option A : Table de dates hardcodée par paroisse

Chaque paroisse maintiendrait un calendrier manuel dans Payload.

**Avantages** :

- Contrôle éditorial total
- Pas de logique algorithmique

**Inconvénients** :

- Oubli annuel quasi-certain (Pâques change chaque année)
- 5 paroisses × ~15 fêtes = 75 entrées à maintenir
- Erreur humaine (date de Pâques fausse = mauvais label pour tous les utilisateurs)

## Option B : Calcul algorithmique côté serveur

Un helper `lib/liturgique/get-feast-for-date.ts` calcule Pâques (Computus) et dérive les fêtes mobiles. Les fêtes fixes sont dans une table en dur.

**Avantages** :

- Zero maintenance annuelle
- Rigoureusement exact (algorithme de Meeus validé depuis des siècles)
- Léger (< 1 ms par calcul)
- Centralisé : toutes les paroisses bénéficient de la même source de vérité

**Inconvénients** :

- Si le diocèse change une date locale (rare), il faut un override

## Décision

**Option B retenue**.

Le calcul est fait côté serveur (dans `getNextMass`) car :

1. SSR : la home reçoit déjà le `NextMassInfo` initial prêt à afficher
2. Coût CPU négligeable (< 1 ms)
3. Pas de risque de divergence client/serveur
4. Le bundle client reste < 3 kB (pas de lib liturgique embarquée)

## Conséquences

- Le client ne fait que formatter et afficher — la logique métier reste serveur.
- Si besoin d'un override éditorial futur, on pourrait ajouter un champ `forceLabel` dans `Evenement` sans casser l'algorithme.
- Tests unitaires garantissent la validité des dates pour les années 2026–2030.
