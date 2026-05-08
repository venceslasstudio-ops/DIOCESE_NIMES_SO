# Story 4-5 : Email confirmation inscription (Resend, conditionnel coût)

Status: backlog

## Story

En tant que **paroissien inscrit à un événement**, je veux recevoir un email de confirmation récapitulant l'événement, mes informations d'inscription et un lien d'annulation directe, afin d'avoir une trace et de pouvoir gérer ma participation sans me reconnecter.

## Acceptance Criteria

- **AC-1** Après une inscription réussie (`inscrireEvenement` — story 4-4), déclencher l'envoi d'un email de confirmation via Resend si et seulement si les deux conditions suivantes sont vraies :
  - L'utilisateur a une adresse email renseignée (toujours le cas via Supabase Auth)
  - Le quota Resend du tier gratuit n'est pas atteint (100 emails/jour) — vérification via un compteur KV `resend:daily:count:<YYYY-MM-DD>` incrémenté à chaque envoi. Si > 95 (marge de sécurité) : logguer `warn` et ne pas envoyer, sans erreur visible pour l'utilisateur.

- **AC-2** Créer le template email `lib/email/templates/inscription-evenement.tsx` avec React Email :
  - Structure : Header avec logo paroisse (URL Supabase Storage), titre événement en Playfair Display (Google Fonts via `@react-email/google-fonts`), date/heure/lieu formatés en français, nombre de places réservées (X adultes, Y enfants), bouton principal `"Voir l'événement"` (lien vers `/communaute/calendrier/[slug]`), bouton secondaire `"Annuler mon inscription"` (lien vers une route de désinscription tokenisée), footer avec nom de la paroisse + adresse + lien mentions légales
  - Responsive : compatible Outlook 2019+, Gmail, Apple Mail, inbox iOS, inbox Android
  - Plain-text alternative générée automatiquement via `renderAsync` de React Email
  - Couleurs : utiliser les CSS variables du design (`--color-primary`, fallback hexadécimal `#7A9E7E`)

- **AC-3** Créer la route de désinscription tokenisée `app/api/inscription/cancel/[token]/route.ts` (GET) :
  - `token` = JWT signé `{ inscriptionId, utilisateurId, exp: now+7jours }` avec `INSCRIPTION_CANCEL_SECRET` (nouvelle variable d'env)
  - Vérification : signature JWT valide + non expiré + inscription toujours `active`
  - Opération : `payload.update({ collection: 'inscriptions', id, data: { statut: 'annulee' } })`
  - Réponse : redirect vers `/communaute/calendrier/[slug]?cancelled=1` (page détail avec banner confirmation)
  - Token à usage unique : invalider en ajoutant l'inscriptionId dans un Set KV `used_cancel_tokens` (TTL 8 jours)

- **AC-4** Créer `lib/email/send-inscription-confirmation.ts` :
  - Signature : `sendInscriptionConfirmation(params: { userEmail: string, userName: string, evenement: Evenement, inscription: Inscription }): Promise<void>`
  - Fire-and-forget depuis `inscrireEvenement` : `void sendInscriptionConfirmation(...).catch(logger.error)`
  - Utiliser `resend.emails.send({ from: 'Paroisses Nîmes Sud-Ouest <noreply@nimes-sud.catholique.fr>', to: userEmail, subject: ..., react: ..., text: ... })`
  - Incrémenter le compteur KV `resend:daily:count:<YYYY-MM-DD>` (TTL 25h) avant/après envoi
  - En cas d'erreur Resend API (réseau, quota) : logger.error sans throw (ne pas bloquer l'inscription)

- **AC-5** Ajouter `INSCRIPTION_CANCEL_SECRET` dans `lib/env.ts` (validation Zod, string min 32 caractères), documenté dans `ENV.md`.

- **AC-6** Ajouter la variable `RESEND_API_KEY` dans `lib/env.ts` si pas déjà présente. Vérifier la cohérence avec l'utilisation existante.

- **AC-7** Tests :
  - `tests/unit/lib/email/inscription-confirmation.test.ts` : rendu React Email → string HTML non vide, présence du titre d'événement, présence du lien "Annuler", format date correct en français
  - `tests/unit/api/cancel-token.test.ts` : token valide → annulation OK, token expiré → 400, token signature invalide → 400, token déjà utilisé → 400
  - `tests/unit/lib/email/quota-check.test.ts` : compteur KV < 95 → envoi, > 95 → skip + warn log

## Tasks / Subtasks

- [ ] **Task 1 — Template React Email (AC: #2)**
  - [ ] 1.1 Installer `@react-email/components` + `react-email` si non installés
  - [ ] 1.2 Créer `lib/email/templates/inscription-evenement.tsx`
  - [ ] 1.3 Tester le rendu en HTML (snapshots Vitest)
  - [ ] 1.4 Vérifier la compatibilité Outlook (inline styles obligatoires)

- [ ] **Task 2 — Service d'envoi (AC: #4, #1)**
  - [ ] 2.1 Créer `lib/email/send-inscription-confirmation.ts`
  - [ ] 2.2 Vérification + incrément quota KV
  - [ ] 2.3 Génération JWT pour lien d'annulation
  - [ ] 2.4 Fire-and-forget dans `app/actions/inscrire-evenement.ts` (story 4-4)

- [ ] **Task 3 — Route annulation tokenisée (AC: #3)**
  - [ ] 3.1 Créer `app/api/inscription/cancel/[token]/route.ts`
  - [ ] 3.2 Vérification JWT + TTL
  - [ ] 3.3 Token à usage unique via KV Set
  - [ ] 3.4 Redirect avec `cancelled=1` param
  - [ ] 3.5 Afficher banner confirmation dans la page détail si `?cancelled=1` (story 4-4)

- [ ] **Task 4 — Variables d'environnement (AC: #5, #6)**
  - [ ] 4.1 Ajouter `INSCRIPTION_CANCEL_SECRET` dans `lib/env.ts` + Zod
  - [ ] 4.2 Documenter dans `ENV.md`
  - [ ] 4.3 Générer et configurer la valeur dans `.env.local` et Cloudflare Pages secrets

- [ ] **Task 5 — Tests (AC: #7)**
  - [ ] 5.1 Créer `tests/unit/lib/email/inscription-confirmation.test.ts`
  - [ ] 5.2 Créer `tests/unit/api/cancel-token.test.ts`
  - [ ] 5.3 Créer `tests/unit/lib/email/quota-check.test.ts`

## Dev Notes

### Template React Email (structure)

```tsx
// lib/email/templates/inscription-evenement.tsx
import {
  Body, Button, Container, Head, Heading, Hr, Html,
  Img, Link, Preview, Section, Text, Font,
} from '@react-email/components'
import { format } from 'date-fns'
import { fr } from 'date-fns/locale'

interface Props {
  userName: string
  evenementTitre: string
  evenementSlug: string
  evenementDateDebut: string // ISO
  evenementLieu?: string
  adultes: number
  enfants: number
  paroisseNom: string
  cancelLink: string
  baseUrl: string
}

export default function InscriptionEvenementEmail(props: Props) {
  const dateFormatted = format(new Date(props.evenementDateDebut), "EEEE d MMMM yyyy 'à' HH'h'mm", { locale: fr })

  return (
    <Html lang="fr">
      <Head>
        <Font fontFamily="Playfair Display" fallbackFontFamily="Georgia"
          webFont={{ url: 'https://fonts.gstatic.com/s/playfairdisplay/v37/nuFvD-vYSZviVYUb_rj3ij__anPXJzI.woff2', format: 'woff2' }}
          fontWeight={700} fontStyle="normal" />
      </Head>
      <Preview>Confirmation d'inscription — {props.evenementTitre}</Preview>
      <Body style={{ backgroundColor: '#f9f7f4', fontFamily: 'Georgia, serif', margin: 0 }}>
        <Container style={{ maxWidth: '600px', margin: '40px auto', backgroundColor: '#ffffff', borderRadius: '8px', overflow: 'hidden' }}>
          {/* Header */}
          <Section style={{ backgroundColor: '#7A9E7E', padding: '24px', textAlign: 'center' }}>
            <Heading style={{ color: '#ffffff', fontFamily: 'Playfair Display, Georgia', margin: 0, fontSize: '22px' }}>
              Paroisses Nîmes Sud-Ouest
            </Heading>
          </Section>

          {/* Body */}
          <Section style={{ padding: '32px 40px' }}>
            <Heading as="h2" style={{ fontFamily: 'Playfair Display, Georgia', color: '#1a1a1a', fontSize: '24px' }}>
              {props.evenementTitre}
            </Heading>
            <Text style={{ color: '#555', fontSize: '16px', lineHeight: '1.6' }}>
              Bonjour {props.userName},
            </Text>
            <Text style={{ color: '#555', fontSize: '16px', lineHeight: '1.6' }}>
              Votre inscription est confirmée. Voici le récapitulatif :
            </Text>

            <Section style={{ backgroundColor: '#f9f7f4', borderRadius: '6px', padding: '16px 20px', margin: '16px 0' }}>
              <Text style={{ margin: '4px 0', color: '#333', fontSize: '15px' }}>📅 {dateFormatted}</Text>
              {props.evenementLieu && <Text style={{ margin: '4px 0', color: '#333', fontSize: '15px' }}>📍 {props.evenementLieu}</Text>}
              <Text style={{ margin: '4px 0', color: '#333', fontSize: '15px' }}>👥 {props.adultes} adulte{props.adultes > 1 ? 's' : ''}{props.enfants > 0 ? ` + ${props.enfants} enfant${props.enfants > 1 ? 's' : ''}` : ''}</Text>
            </Section>

            <Button href={`${props.baseUrl}/communaute/calendrier/${props.evenementSlug}`}
              style={{ backgroundColor: '#7A9E7E', color: '#ffffff', borderRadius: '6px', padding: '12px 24px', fontSize: '16px', fontWeight: 'bold', textDecoration: 'none', display: 'inline-block', marginTop: '16px' }}>
              Voir l'événement
            </Button>
          </Section>

          <Hr />

          <Section style={{ padding: '16px 40px 32px' }}>
            <Text style={{ fontSize: '13px', color: '#888' }}>
              Vous souhaitez annuler votre inscription ?{' '}
              <Link href={props.cancelLink} style={{ color: '#7A9E7E' }}>Cliquez ici</Link>
              {' '}(lien valable 7 jours).
            </Text>
            <Text style={{ fontSize: '12px', color: '#aaa', marginTop: '8px' }}>
              {props.paroisseNom} — <Link href={`${props.baseUrl}/mentions-legales`} style={{ color: '#aaa' }}>Mentions légales</Link>
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  )
}
```

### Génération JWT pour lien d'annulation

```typescript
import { SignJWT, jwtVerify } from 'jose'

const secret = new TextEncoder().encode(getEnv().INSCRIPTION_CANCEL_SECRET)

export async function generateCancelToken(inscriptionId: string, utilisateurId: string): Promise<string> {
  return new SignJWT({ inscriptionId, utilisateurId })
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime('7d')
    .setIssuedAt()
    .sign(secret)
}

export async function verifyCancelToken(token: string): Promise<{ inscriptionId: string; utilisateurId: string }> {
  const { payload } = await jwtVerify(token, secret)
  return payload as { inscriptionId: string; utilisateurId: string }
}
```

### Compteur quota Resend KV

```typescript
// lib/email/resend-quota.ts
import { getRequestContext } from '@cloudflare/next-on-pages'
import { format } from 'date-fns'

const DAILY_LIMIT = 95 // marge sur les 100 du tier gratuit

export async function checkAndIncrementResendQuota(): Promise<boolean> {
  try {
    const { env } = getRequestContext()
    const kv = env.RATE_LIMIT_KV // réutilise le même binding KV
    const key = `resend:daily:count:${format(new Date(), 'yyyy-MM-dd')}`

    const current = await kv.get(key)
    const count = current ? parseInt(current, 10) : 0

    if (count >= DAILY_LIMIT) return false

    await kv.put(key, String(count + 1), { expirationTtl: 25 * 3600 }) // TTL 25h
    return true
  } catch {
    // En dev (pas de KV) : autoriser l'envoi
    return true
  }
}
```

### Pièges à éviter

- ❌ Ne **PAS** bloquer l'inscription si l'envoi email échoue — fire-and-forget obligatoire
- ❌ Ne **PAS** utiliser `jose` sans vérifier la compatibilité CF Workers (`jose` est pure JS, OK)
- ❌ Ne **PAS** oublier le plain-text fallback dans `resend.emails.send` — spam score réduit
- ❌ Ne **PAS** loguer le contenu de l'email complet (peut contenir PII) — loguer seulement `{ to, evenementId, durationMs }`
- ❌ Ne **PAS** exposer `INSCRIPTION_CANCEL_SECRET` dans le bundle client — variable serveur uniquement
- ⚠️ Le token JWT contient `inscriptionId` et `utilisateurId` — ces données sont dans l'URL de l'email. Ne pas inclure d'autres PII.
- ⚠️ Tester le template email avec un vrai client mail ou litmus si possible — les inline styles sont critiques pour Outlook.

### Project Structure Notes

```
lib/
  email/
    templates/inscription-evenement.tsx    (nouveau)
    send-inscription-confirmation.ts       (nouveau)
    resend-quota.ts                        (nouveau)
    cancel-token.ts                        (nouveau)
app/
  api/inscription/cancel/[token]/route.ts  (nouveau)
tests/
  unit/lib/email/
    inscription-confirmation.test.ts       (nouveau)
    quota-check.test.ts                    (nouveau)
  unit/api/
    cancel-token.test.ts                   (nouveau)
ENV.md                                     (modifié — INSCRIPTION_CANCEL_SECRET)
lib/env.ts                                 (modifié — INSCRIPTION_CANCEL_SECRET)
app/actions/inscrire-evenement.ts          (modifié — appel send email)
```

### References

- [Source: .claude/PRD.md — email transactionnel Resend]
- [Source: .claude/CLAUDE.md — Email : Resend (transactionnel)]
- [Source: _bmad-output/implementation-artifacts/4-4-event-registration-non-nominative-cancel.md]
- [Source: lib/env.ts — pattern Zod validation]

### Library/Framework Requirements

- `@react-email/components` (à installer si absent) : composants email React
- `react-email` (à installer si absent) : renderAsync
- `jose` (à vérifier / installer) : JWT signing CF Workers compatible
- `resend` (déjà installé — story 1.14)

### Testing Requirements

- **Unit Vitest** :
  1. `InscriptionEvenementEmail` render → string HTML non vide
  2. HTML contient le titre d'événement
  3. HTML contient le lien d'annulation
  4. `format` date en français (`dimanche 7 juin 2026 à 10h00`)
  5. `verifyCancelToken` token valide → `{ inscriptionId, utilisateurId }`
  6. `verifyCancelToken` token expiré (mock `Date.now`) → throw
  7. `verifyCancelToken` token signé avec mauvais secret → throw
  8. `checkAndIncrementResendQuota` count=94 → true; count=95 → false

## Security Requirements

- `INSCRIPTION_CANCEL_SECRET` : string aléatoire ≥ 32 caractères, générée via `openssl rand -hex 32`. Ne jamais committer dans le code.
- Token JWT à usage unique : une fois utilisé, l'`inscriptionId` est mis dans le KV Set `used_cancel_tokens`. TTL 8 jours pour correspondre à l'expiration du token + 1 jour de marge.
- Vérification côté serveur que l'utilisateur dans le JWT correspond à l'inscription (même si le token est signé, défense en profondeur).
- Pas de PII dans les logs (email, nom) — hash ou tronquer.
- Rate limit sur la route `cancel/[token]` : 5 requêtes / minute / IP pour éviter la force brute.

## Performance Budget

- Envoi email Resend (réseau) : non bloquant (fire-and-forget)
- Génération JWT : < 1 ms
- Lecture/écriture KV quota : < 5 ms (Cloudflare KV edge)
- Rendu React Email en HTML : < 10 ms

## Observability Requirements

- Log Pino `info` : `{ op: 'email.sent', type: 'inscription', evenementId, durationMs }` (pas d'email dans le log)
- Log Pino `warn` : `{ op: 'email.skipped', reason: 'daily_quota', evenementId }` si quota atteint
- Log Pino `error` : `{ op: 'email.failed', evenementId, errMessage }` si Resend API error

## Quality Gates (Definition of Done)

**Accord 6 : Fichiers commités avant DONE.**

**Code & Build**
- [ ] `pnpm lint` 0 erreur, 0 warning
- [ ] `pnpm typecheck` 0 erreur
- [ ] `pnpm build:cf` pass sans warning
- [ ] `gitleaks` 0 secret — `INSCRIPTION_CANCEL_SECRET` non commité

**Accord 2 : Rate limit KV sur route cancel.**
- [ ] Route `cancel/[token]` utilise `rateLimitKV`

**Tests & Coverage**
- [ ] `pnpm test` 100 % vert (≥ 8 cas unitaires)
- [ ] Token expiré → 400 vérifié
- [ ] Token usage unique → 2e utilisation → 400 vérifié
- [ ] Quota dépassé → skip email + warn log vérifié

**Email**
- [ ] Email preview (React Email dev server ou snapshot HTML) validé visuellement
- [ ] Plain-text fallback présent dans `resend.emails.send`
- [ ] En-têtes Resend : `from` est `noreply@nimes-sud.catholique.fr`

**Env**
- [ ] `INSCRIPTION_CANCEL_SECRET` documenté dans `ENV.md`
- [ ] Variable présente dans `lib/env.ts` avec validation Zod

**Documentation**
- [ ] Story : `Completion Notes`, `File List`, `Change Log` remplis

## Dev Agent Record

### Agent Model Used

_À remplir par l'agent_

### Debug Log References

_À remplir par l'agent_

### Completion Notes List

- [ ] Fichiers commités : oui / non _(Accord 6 — OBLIGATOIRE)_

### File List

**Nouveaux fichiers :**
_À remplir par l'agent_

**Fichiers modifiés :**
_À remplir par l'agent_

### Review Findings

_À remplir lors de la revue_

## Change Log

- 2026-05-09 : Story créée pour Epic 4.
