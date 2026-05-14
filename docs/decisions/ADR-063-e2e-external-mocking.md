# ADR-063 : Mocking externe systématique en E2E

## Statut

Accepté

## Contexte

Les tests E2E touchant des vrais services (Resend, AELF, Supabase Auth) produisent des flakes et coûtent cher.

## Décision

Tous les services externes sont mockés en E2E CI :

- Supabase Auth → intercept OTP/verify
- Resend → intercept POST api.resend.com
- AELF → fixture JSON statique
- Plausible/Sentry → route abort ou fulfill vide
- Push API → fake PushManager via addInitScript
- Meilisearch → fixture hits

## Exceptions

- Smoke prod utilise vraies APIs (compte test isolé)
- Supabase DB reste réel (preview DB)

## Conséquences

- Déterminisme total en CI
- Pas de quota Resend consommé
- AELF fixtures à mettre à jour si format change
