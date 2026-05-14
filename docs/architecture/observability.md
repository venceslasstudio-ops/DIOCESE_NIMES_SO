# Observabilité — Architecture

## Stack observabilité

```
┌─────────────────────────────────────────────────────────────┐
│  Pino (logs structurés)  │  Sentry (erreurs + traces)    │
│  ──────────────────────  │  ─────────────────────────    │
│  • info/warn/error       │  • captureException           │
│  • JSON stdout / Logtail │  • startSpan (traces)          │
│  • Server + client       │  • Session Replay (masquée)    │
│                          │  • Web Vitals (INP/LCP/CLS)   │
└─────────────────────────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────┐
│  Plausible (analytics anonymes, cookie-less)                 │
│  ─────────────────────────────────────────                   │
│  • Page views, events custom, sources, devices               │
│  • Aucune donnée personnelle, aucun cookie                   │
└─────────────────────────────────────────────────────────────┘
```

## Flux Sentry

```
Browser / Next.js / Edge
         │
         ├── Error Boundary ──► Sentry.captureException()
         ├── Web Vitals ──────► Sentry.setMeasurement()
         ├── Spans manuels ───► Sentry.startSpan()
         │
         ▼
   /monitoring/tunnel (route Next.js, forward Sentry)
         │
         ▼
   *.ingest.sentry.io
         │
         ▼
   Sentry SaaS Dashboard
```

## Environnements

| Env           | Sentry                    | Tracing               | Replay                   | Sourcemaps |
| ------------- | ------------------------- | --------------------- | ------------------------ | ---------- |
| `development` | Désactivé (opt-in manuel) | 0 %                   | 0 %                      | Non        |
| `test`        | Désactivé                 | 0 %                   | 0 %                      | Non        |
| `preview`     | Activé                    | 100 %                 | 0 %                      | Oui (CI)   |
| `production`  | Activé                    | 10 % (100 % critical) | 1 % session, 100 % error | Oui (CI)   |

## Rôles distincts

- **Pino** : source de vérité applicative, logs structurés, debugging
- **Sentry** : agrégation d'erreurs, performance, replay masqué
- **Plausible** : analytics anonymes, pas de PII

## Coexistence Pino ↔ Sentry

Pino reste la source de vérité. Sentry est complémentaire :

- Chaque `logger.error()` peut être accompagné d'un `Sentry.captureException()` (wrapper `withAction`)
- Pas d'intégration automatique Pino → Sentry (exclue par design pour garder le contrôle)
