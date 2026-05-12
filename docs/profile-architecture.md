# Architecture — Profil utilisateur (Story 6.1)

## Overview

- `GET /api/profile/me` — retourne le profil sérialisé du user connecté.
- `PATCH /api/profile/me` — mise à jour partielle avec validation Zod stricte, rate-limiting, audit-log.
- `POST /api/profile/photo` — upload photo, magic-bytes + resize Sharp → WebP 512×512, stockage Supabase.

## Validation layers

1. **Zod schema** (`lib/profile/profile-schema.ts`) : types + règles (nom 2-80, bio ≤500, champsCustom ≤200/40).
2. **Business rules** (`app/api/profile/me/route.ts`) : photoUrl whitelist, anti-escalation (champs interdits), champsCustom ≤8.
3. **Sanitization** : bio via `sanitizeBio` (marked + sanitize-html, CSP compliant).

## Sérialisation

`serializeProfile` convertit le Payload user en `ProfileMe` avec normalisation de `paroisse` et `champsCustom`.

## UI

- `<UserAvatar>` : fallback photo → saint slug → initiales (déterministe, gradient).
- `/parametres/profil` : Server Component, page `ProfileForm` client avec auto-save (`useAutoSave`).
- Composants : `SaveIndicator`, `PhotoUploader`, `BioEditor`, `CustomFieldsEditor`.

## Sécurité

- Rate limiting : 30 PATCH/min, 5 uploads/5min via Cloudflare KV.
- Audit log : `audit-logs` collection, diff payload, IP anonymisée.
- Photo : magic bytes, Sharp resize, Supabase Storage.

## Tests

- Unit : `sanitize-bio.test.ts`, `custom-fields.test.ts`, `user-avatar.test.tsx`
- API : `profile/me.test.ts`, `profile/photo.test.ts`
