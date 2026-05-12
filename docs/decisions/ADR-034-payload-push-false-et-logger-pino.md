# ADR-034 : `db.push: false` côté Payload + `pino` exclu du bundle Next

## Contexte

Deux incidents bloquants identifiés le 2026-05-12 lors d'un démarrage `pnpm dev`
sur un cache `.next` propre :

1. **Schema push interactif au boot Payload** — l'adapter `postgres` de Payload
   compare le schéma TypeScript (collections + globals) à l'état de la DB
   Supabase et, en cas de divergence, demande sur stdin :
   - de **créer** les colonnes manquantes (`qr_invitations_enabled`, story 6.5) ;
   - de **supprimer** les colonnes orphelines (`digest_pilot_emails`,
     `digest_auto_validate_after_hours`, `ios_install_dismissed_at`).
     Le prompt bloque toutes les requêtes vers `getPayload()` → la page d'accueil
     reste suspendue ~57 s puis retourne 200 fortuit, et le navigateur abandonne.
     Sur Cloudflare Pages (production), il n'y a aucun stdin : ce code-path est
     inutilisable.

2. **`uncaughtException` du worker `pino`** — en dev, `lib/logger.ts` configure
   un transport `pino-pretty` qui spawn un `worker_thread`. Le bundling Next
   réécrit les chemins de `require`, et la résolution du worker casse :
   ```
   Cannot find module '.next/server/vendor-chunks/lib/worker.js'
   Error: the worker has exited
   ```
   Le SSR continue (la page rend), mais chaque `logger.error` crashe un worker
   et pollue les logs.

## Décision

1. **`db.push: false`** dans `postgresAdapter()` ([payload.config.ts:99](../../payload.config.ts#L99)).
   Toute modification de schéma passe **exclusivement** par une migration
   Payload commitée :

   ```bash
   pnpm payload:migrate:create -- --name <description>
   pnpm payload:migrate
   ```

   Aligne le code sur la convention déjà documentée dans `CLAUDE.md`
   ("Ne jamais modifier le schéma à la main… toujours via migration Payload").

2. **`serverExternalPackages: ['pino', 'pino-pretty', 'pino-worker', 'thread-stream']`**
   dans [next.config.ts](../../next.config.ts#L23). Force Next à laisser ces
   packages en `require()` natif Node, ce qui restaure la résolution du worker
   thread de `pino-pretty` en dev.

3. **Drift résolu** en restaurant les 3 champs dans les schémas Payload (cf.
   [payload-types.ts](../../payload-types.ts)) plutôt que de les supprimer en
   DB — les routes consommatrices sont toujours en production :
   - `globals/Settings.ts` → `digestPilotEmails` (`type: 'json'`, matche la
     colonne `jsonb` créée par `migrations/20260511_160000_settings_digest_pilot.ts`)
   - `globals/Settings.ts` → `digestAutoValidateAfterHours` (`type: 'number'`)
   - `collections/Utilisateurs.ts` → `iosInstallDismissedAt` (`type: 'date'`)

## Rationale

- **Stateless production** — Cloudflare Pages n'a pas de stdin. Tout schema push
  interactif est mort-né en prod. `push: false` rend le comportement dev
  identique au comportement prod : migrations only.
- **Source de vérité unique** — le drift TS/DB observé venait précisément de
  l'absence de garde-fou : des fields ont été retirés des collections sans
  migration de drop, et les routes ont compensé par des casts `as unknown as`.
  En passant en `push: false` + en restaurant les fields, on remet le TS comme
  source de vérité et on supprime tous les casts.
- **Worker pino** — alternative envisagée : virer `pino-pretty` en dev et
  cracher du JSON brut. Rejeté : la pretty-print en dev est précieuse pour le
  debug. `serverExternalPackages` est le fix recommandé par la doc Pino pour
  Webpack (`https://getpino.io/#/docs/web?id=webpack`) et coûte 0 perf.

## Alternatives rejetées

- **Garder `push: true` et automatiser `y` via env var** — la doc Payload ne
  documente pas de tel toggle, et masquer un prompt destructif derrière un
  flag est précisément l'erreur qui a créé le drift initial.
- **Migration de drop des 3 colonnes** — casserait la prod :
  - `/api/install-prompt/dismiss` (story 7.3) écrit `iosInstallDismissedAt` à
    chaque dismiss de la mini-fiche d'installation iOS PWA.
  - `/api/cron/newsletter-compose` lit `digestPilotEmails` pour étendre la
    liste des destinataires pilote du digest (story 5.7).
  - `/api/cron/newsletter-send` lit `digestAutoValidateAfterHours` pour la
    fenêtre d'auto-validation du digest.
- **`type: 'array'` pour `digestPilotEmails`** — Payload générerait une table
  relationnelle `settings_digest_pilot_emails`, incompatible avec la colonne
  `jsonb` existante. Garder `type: 'json'` matche la DB sans nouvelle migration.

## Conséquences

### Pour les contributeurs

- Tout nouveau field dans une collection ou global Payload **doit** être
  accompagné d'une migration. Le `pnpm dev` ne corrige plus le schéma tout
  seul ; il échouera silencieusement (champ inexistant côté DB) si on oublie.
- Avant un boot dev, vérifier `pnpm payload:migrate:status` si on vient de
  pull une branche qui touche aux collections.
- L'UI admin du field `digestPilotEmails` est un éditeur JSON brut. Format
  attendu : `[{"email": "x@y.fr"}, ...]`. Si on veut une UI typée à terme,
  prévoir une migration JSONB → table relationnelle + bascule en
  `type: 'array'`.

### Pour le code

- Les casts `as unknown as { … }` autour de `settings.digestPilotEmails`,
  `settings.digestAutoValidateAfterHours` et `utilisateurs.iosInstallDismissedAt`
  ne sont plus nécessaires. Les types Payload couvrent maintenant ces 3 champs.
- `digestPilotEmails` étant typé `JsonValue`, garder un `Array.isArray()`
  runtime-check avant `.map()` ([app/api/cron/newsletter-compose/route.ts:99](../../app/api/cron/newsletter-compose/route.ts#L99)).

### Pour l'infra

- Aucun changement d'env vars ni de wrangler.toml. La config CF Pages reste
  identique.

## Références

- [payload.config.ts:93-100](../../payload.config.ts#L93-L100)
- [next.config.ts:22-27](../../next.config.ts#L22-L27)
- [globals/Settings.ts](../../globals/Settings.ts)
- [collections/Utilisateurs.ts](../../collections/Utilisateurs.ts)
- [migrations/20260511_140000_utilisateurs_ios_install_dismissed.ts](../../migrations/20260511_140000_utilisateurs_ios_install_dismissed.ts)
- [migrations/20260511_160000_settings_digest_pilot.ts](../../migrations/20260511_160000_settings_digest_pilot.ts)
