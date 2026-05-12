# Rate limiting — politique projet

> **Source unique de vérité** : `lib/rate-limit/kv.ts` (Cloudflare KV binding
> `RATE_LIMIT_KV`). Aucune implémentation in-memory (`new Map()`) ne tient
> sous l'environnement stateless de Cloudflare Pages — voir CLAUDE.md.

## Pourquoi

Chaque endpoint mutatif (POST/PATCH/DELETE) doit limiter le débit pour :

- protéger la DB des bursts hostiles ou bugués (formulaire en boucle, retry agressif),
- protéger Supabase Auth et Storage d'abus (uploads photo, envoi email),
- offrir un signal `Retry-After` propre côté client.

## Catégories standard

| Catégorie                          | Limite | Fenêtre | Préfixe KV                 | Exemples                                      |
| ---------------------------------- | ------ | ------- | -------------------------- | --------------------------------------------- |
| **Mutation profil légère**         | 30     | 60 s    | `profile_patch`            | `PATCH /api/profile/me`, `/api/preferences/*` |
| **Upload média lourd**             | 5      | 5 min   | `profile_photo`            | `POST /api/profile/photo`                     |
| **Action critique RGPD**           | 2      | 24 h    | `account_delete`           | demande suppression, demande export           |
| **Action modération courante**     | 30     | 1 h     | `mod-warn` / `mod-resolve` | warn, prendre en charge ticket                |
| **Action modération lourde**       | 10     | 1 h     | `mod-suspend`              | suspension, lifting                           |
| **Batch modération**               | 5      | 1 h     | `mod-bulk`                 | bulk-resolve                                  |
| **Workflow vérification**          | 2      | 24 h    | `verif_request`            | nouvelle demande vérification                 |
| **Fetch calendar privé**           | 180    | 1 h     | `cal_perso`                | `GET /api/calendar/perso/[token].ics`         |
| **Création token calendrier**      | 10     | 1 h     | `cal_token_create`         | rotation token                                |
| **Formulaire public (intentions)** | 5      | 1 h     | `rl_intentions`            | `POST /api/intentions-priere`                 |

> Une limite très permissive de fetch (`180/h`) est nécessaire pour le calendar
> privé : iCloud, Google Calendar et Outlook resynchronisent toutes les 5-15 min
> chacun. Un seul utilisateur peut donc consommer 30-60 req/h légitimement.

## Conventions de réponse

Toujours retourner 429 + headers :

```ts
return NextResponse.json(
  { error: 'Trop de requêtes. Réessayez plus tard.' },
  {
    status: 429,
    headers: {
      'Retry-After': String(rateLimit.retryAfterSeconds),
      'Cache-Control': 'private, no-store',
    },
  },
)
```

## Anti-patterns interdits

1. **In-memory `Map<id, timestamp>`** : ne fonctionne pas sur Cloudflare Pages
   (chaque requête peut tomber sur une instance différente).
2. **Limites sur GET public sans cache** : préférer un cache CDN agressif.
3. **Limites globales (un seul bucket pour tous)** : toujours scope par
   `user.id` (ou IP anonymisée pour les anonymes).

## Évolutions Epic 9

Story 9.4 doit auditer chaque endpoint et publier un tableau exhaustif. Ce
document est le contrat intermédiaire pendant Epic 7/8.
