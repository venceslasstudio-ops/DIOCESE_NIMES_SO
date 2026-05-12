# ADR-018 — Radio buttons plutôt que slider pour la taille du texte

**Date :** 2026-05-11
**Statut :** Accepté

## Contexte

La taille du texte est réglable sur 4 valeurs : 16, 18, 20, 22 px. Deux patterns UI sont
envisageables :

1. **Slider** (`<input type="range">`)
2. **Radio buttons** (`<input type="radio">`)

## Décision

Radio buttons en v1, slider possible en v2.

## Raisons

**Accessibilité :**

- Les sliders natifs sont peu accessibles sur iOS Safari (zone de touch trop petite, retour
  haptique absent, VoiceOver announce mal les valeurs).
- Les radio buttons natifs (`<input type="radio">`) sont gérés nativement par tous les SR
  (VoiceOver iOS, TalkBack Android, NVDA Windows) avec annonce correcte du pattern
  "Taille, 20px, sélectionné, 3 sur 4".
- WCAG AAA (story 9.3) requiert une accessibilité maximale.

**Simplicité d'implémentation :**

- 4 valeurs discrètes — un slider continu serait trompeur (l'utilisateur s'attendrait à
  pouvoir choisir 19px).
- Radio buttons : 0 dépendance JS supplémentaire, comportement 100% natif.

**Performance :**

- Radio buttons : < 0.5 kB de JSX, pas de listeners `onInput` fréquents.
- Slider : nécessite un listener `mousemove`/`touchmove` et un debounce supplémentaire.

## Conséquences

- La taille du texte est réglée par clic sur l'une des 4 options (preview immédiat).
- Un slider pourrait être ajouté en v2 comme alternative visuelle (en parallèle des radios).
