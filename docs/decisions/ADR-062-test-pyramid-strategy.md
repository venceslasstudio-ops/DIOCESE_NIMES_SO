# ADR-062 : Stratégie pyramide de test

## Statut

Accepté

## Contexte

Avant go-live production, il faut une stratégie de test cohérente couvrant unit → integration → E2E.

## Décision

| Couche      | Poids | Outil      | Seuil coverage       |
| ----------- | ----- | ---------- | -------------------- |
| Unit        | 70%   | Vitest     | 80% lib/\* critiques |
| Integration | 20%   | Vitest     | 60% flows API        |
| E2E         | 10%   | Playwright | 95% green matrix     |

## Conséquences

- E2E ne teste que les flows utilisateurs critiques (27 flows)
- Les mocks systématiques évitent les flakiness externes
- Vitest coverage threshold dans `vitest.config.ts`
