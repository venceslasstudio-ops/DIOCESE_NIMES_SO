# ADR-005 : Structure imbriquée pour les préférences de notification

## Contexte

Story 5.4 demande des préférences granulaires : par type d'événement (8 types), par canal (3 canaux), par paroisse (5 paroisses), plus digest et quiet hours.

## Option A : structure plate (v1)

```json
{
  "annonces": true,
  "homelies": true,
  ...
}
```

- **Pro** : simple, pas de nesting
- **Con** : ne supporte pas multi-canal, multi-paroisse, quiet hours. Impossible d'étendre sans casser.

## Option B : structure imbriquée (v2)

```json
{
  "version": 2,
  "byType": { "annonces": { "push": true, "email": false, "inApp": true }, ... },
  "byParoisse": { "bethleem": { "enabled": true } },
  "digestEmail": { ... },
  "quietHours": { ... }
}
```

- **Pro** : extensible, auto-descriptive, supporte toutes les dimensions
- **Con** : plus verbeuse, nécessite migration v1→v2

## Décision

Option B. La migration se fait progressivement via hook `afterRead` (pas de migration DB destructive).

## Conséquences

- Champ `json` Payload suffisant — pas besoin de table relationnelle
- Versioning explicite (`version: 2`) pour détecter et migrer automatiquement
- Zod validation au `beforeChange` pour garantir l'intégrité
