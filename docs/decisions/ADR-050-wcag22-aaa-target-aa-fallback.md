# ADR-050 : Cible WCAG 2.2 AAA avec plancher AA strict

## Contexte

Le public de la plateforme est composé majoritairement de paroissiens âgés (60–90 ans) présentant fréquemment :

- Presbytie / DMLA / cataracte (besoin contraste fort)
- Tremblements / arthrose (besoin cibles tactiles ≥ 44×44 px)
- Troubles cognitifs légers (besoin instructions claires, pas de timeout)

## Décision

**Cible AAA**, avec **AA strict** comme plancher inconditionnel.

Tout élément qui ne peut pas atteindre AAA doit être :

1. Ajusté si possible (token couleur, taille de police)
2. Cantonné au texte large (≥ 24 px ou ≥ 18.66 px gras) si pertinent
3. Documenté comme exception justifiée dans `docs/audits/a11y-baseline.md`

## Conséquences

- Les tokens couleurs sont contraints (matrice de contraste obligatoire)
- Les audits sont récurrents semestriels
- Le tooling axe-core + Pa11y + eslint-plugin-jsx-a11y est intégré à la CI
- Les transcripts lecteur d'écran sont requis avant chaque mise en production majeure

## Alternatives écartées

- **AA seul** : insuffisant pour le public cible âgé
- **AAAA** : n'existe pas dans WCAG 2.2

## Date

2026-05-13 — Story 9.3
