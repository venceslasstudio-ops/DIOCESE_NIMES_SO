# Onboarding

## Vue d'ensemble

L'onboarding est un flow de 4 écrans skippable (sauf écran 4) pour les nouveaux utilisateurs connectés :

1. **Valeur** — Présentation de l'app
2. **Paroisse** — Choix de la paroisse principale
3. **Notifications** — Opt-in push (Web / iOS PWA)
4. **CGU & Confidentialité** — Acceptation obligatoire

## State machine

```
[ Valeur ] --next--> [ Paroisse ] --next--> [ Notifications ] --next--> [ Legal ]
     |                      |                        |                       |
   skip                  skip (paroisse null)     skip                   no-skip
```

- `skip` = `localStorage.onboardingSkipped=<userId>`, redirige `/`. Aucune écriture DB.
- `complete` = POST `/api/onboarding/complete` → met à jour `paroisse`, `acceptedCguVersion`, `acceptedConfidentialiteVersion`.

## Détermination du besoin

`lib/onboarding/needs-onboarding.ts` compare :

- `user.paroisse === null` → missing `paroisse`
- `user.acceptedCguVersion !== legal.cguVersion` → missing `cgu`
- `user.acceptedConfidentialiteVersion !== legal.confidentialiteVersion` → missing `confidentialite`

Si **aucun** missing → `needed = false`. L'utilisateur ne revoit jamais l'onboarding sauf bump de version.

### Initial step

| missingSteps                 | initialStep |
| ---------------------------- | ----------- |
| `['paroisse', 'cgu', …]`     | 1           |
| `['cgu', 'confidentialite']` | 4           |

## Middleware redirect

`middleware.ts` vérifie `app_metadata.cguAccepted` / `confAccepted` du JWT Supabase (best-effort Edge).

- Si `!cguOk || !confOk` → redirect `/onboarding?next=<currentPath>`
- Exemptions : `/onboarding`, `/connexion`, `/auth`, `/legal`, `/api`, `/admin`, `/offline`, assets

La page `/onboarding` fait la vérification canonique côté serveur (Payload).

## iOS PWA spécifique

- **iOS non installé** → instructions d'installation PWA (pas de bouton "Activer")
- **iOS installé (standalone)** → comportement Web classique avec `Notification.requestPermission()`

## Anti-darkpattern

- Checkboxes décochées par défaut
- Bouton "Terminer" désactivé tant que les 2 checkboxes ne sont pas cochées
- Liens CGU/Confidentialité ouvrent dans un nouvel onglet (`target="_blank"`)

## Sécurité

- **Anti-replay CGU** : endpoint refuse version obsolète (422)
- **Rate-limit** : 5 POST / 60 s / user
- **Anti-CSRF** : vérification Origin header
- **Audit log** : `action=onboarding.complete` à chaque complétion
