# ADR-048 : Stratégie Sampling & PII Sentry

## Contexte

Story 9.1 définit la configuration Sentry : sampling, scrubbing, replay privacy.

## Décisions

### 1. Sampling adaptatif

| Métrique                   | Dev/Test | Preview | Production           |
| -------------------------- | -------- | ------- | -------------------- |
| `tracesSampleRate`         | 0        | 1.0     | 0.1 (100 % critical) |
| `replaysSessionSampleRate` | 0        | 0       | 0.01                 |
| `replaysOnErrorSampleRate` | 0        | 1.0     | 1.0                  |

**Justification** :

- Dev/test : pas de tracing pour éviter le bruit local
- Preview : 100 % tracing pour valider les spans avant prod
- Production : 10 % général suffisant pour repérer les patterns ; 100 % sur `critical` (push, missions, dons, auth) pour garantir l'observabilité des flux sensibles

### 2. Scrubbing applicatif + serveur

**Scrubbing dans le SDK** (`beforeSend` / `beforeBreadcrumb`) :

- Supprime cookies, headers sensibles, query params sensibles
- Remplace emails par `[email]` dans tout le payload
- Filtre breadcrumbs `fetch` sur `/api/messagerie/` et `/api/auth/`

**Double-check serveur** : Data Scrubbing activé dans Sentry UI (`Settings → Security & Privacy`)

**Justification** : defense in depth. Si un champ PII passe le scrubbing applicatif, le serveur a une deuxième chance de le masquer.

### 3. Replay masquage total

- `maskAllText: true`
- `maskAllInputs: true`
- `blockAllMedia: true`
- `data-sensitive` sur tous les formulaires sensibles

**Justification** : la plateforme gère des données personnelles (profils, messagerie privée, intentions de prière). Le masquage total est **opt-in strict** — jamais de révélation accidentelle. Aucun opt-out utilisateur n'est proposé.

## Conséquences

- 3 replays manuels doivent être vérifiés à chaque mise en prod (QA)
- `data-sensitive` doit être audité sur tout nouveau formulaire
- Pas de replay en dev/preview (réduit les coûts et les fuites)
