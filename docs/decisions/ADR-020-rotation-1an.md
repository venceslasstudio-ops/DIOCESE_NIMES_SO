# ADR-020 — Rotation forcée après 1 an d'inactivité

## Contexte

Les tokens calendriers sont des secrets long-terme (pas d'expiration naturelle). Si un utilisateur crée un token puis oublie son existence, le token reste actif indéfiniment.

## Décision

Révoquer automatiquement les tokens non utilisés depuis **plus de 365 jours**. Un cron daily effectue cette rotation forcée.

## Rationale

### Pourquoi 1 an ?

- **Sécurité** : réduit la surface d'attaque des tokens oubliés.
- **UX acceptable** : un token inactif pendant 1 an signifie probablement que l'utilisateur ne s'en sert plus.
- **Légèreté** : pas de gestion complexe de rappel email avec renouvellement. Juste une révocation + log.

### Pourquoi pas 3 mois ?

- Trop agressif. Certains utilisateurs n'ouvrent leur agenda externe que sporadiquement.
- Le rate-limit (60 req/h) protège déjà contre un usage abusif.

### Pourquoi pas sans limite ?

- Tokens oubliés = surface d'attaque croissante.
- RGPD : les données ne doivent pas être conservées indéfiniment sans justification.

## Conséquences

- Un token inactif > 365j devient 404.
- L'utilisateur doit recréer un token via `/parametres/calendriers` s'il veut réactiver la synchro.
- Le cron log chaque rotation forcée (`calendar.token.revoked` avec `reason: inactive_1y`).
- Pas d'email envoyé actuellement (stub — peut être branché sur Resend si besoin).

## Alternatives rejetées

- **Expiration JWT** : incompatible avec le format `.ics` (les agendas externes ne supportent pas les tokens qui expirent).
- **Notification email à J-30** : complexité additionnelle pour un cas marginal. On privilégie la simplicité.
- **Webhook de renouvellement** : incompatible avec les agendas iCal (pas de webhook standard).
