# Story 4-3 : Endpoint `/api/calendar/[paroisse].ics` + `/api/calendar/liturgique.ics`

Status: done

## Story

En tant que **paroissien ou visiteur**, je veux m'abonner aux calendriers de ma paroisse et au calendrier liturgique via une URL `.ics` standard, afin d'intégrer automatiquement les événements dans mon application de calendrier (iOS Calendrier, Google Calendar, Thunderbird) sans manipulation manuelle.

## Acceptance Criteria

- **AC-1** Créer la route `app/api/calendar/[slug]/route.ts` (GET) où `[slug]` est le slug d'une paroisse parmi les 5 paroisses valides OU la valeur littérale `toutes`. Cette route génère un flux iCalendar (RFC 5545) complet pour la paroisse demandée.

- **AC-2** Créer la route `app/api/calendar/liturgique/route.ts` (GET). Cette route génère un calendrier liturgique iCal pour l'année en cours et les 12 prochains mois. Les événements sont calculés à partir de `lib/utils/liturgical-calendar.ts` (créé story 3-3) et incluent : Dimanche de Pâques, Ascension, Pentecôte, Noël, Épiphanie, Toussaint, 1er dimanche de l'Avent, début du Carême. Chaque événement a un `SUMMARY`, `DTSTART` (date uniquement, pas d'heure), `DESCRIPTION` (temps liturgique + couleur).

- **AC-3** Format iCalendar strict :
  - `PRODID:-//Paroisses Nîmes Sud-Ouest//Calendar 1.0//FR`
  - `VERSION:2.0`
  - `CALSCALE:GREGORIAN`
  - `METHOD:PUBLISH`
  - `X-WR-CALNAME:<nom lisible>` (ex: `Bethléem — Événements` ou `Calendrier Liturgique`)
  - `X-WR-TIMEZONE:Europe/Paris`
  - Composant `VTIMEZONE` pour `Europe/Paris` (règles DST correctes)
  - Chaque événement : `VEVENT` avec `UID` unique (`<id>-<dateDebut>@nimes-sud.catholique.fr`), `DTSTART`, `DTEND` (si absent : `DTSTART` + 1h), `SUMMARY`, `DESCRIPTION`, `LOCATION`, `URL` (lien vers la page détail de l'événement), `CATEGORIES` (catégorie Payload)
  - Pour les événements récurrents : inclure `RRULE:<valeur>` dans le VEVENT (pas besoin d'expansion, les clients iCal gèrent)

- **AC-4** Cache et headers HTTP :
  - `Cache-Control: public, s-maxage=3600, stale-while-revalidate=86400` (1h edge cache, 24h stale)
  - `Content-Type: text/calendar; charset=utf-8`
  - `Content-Disposition: attachment; filename="paroisse-<slug>.ics"` ou `"liturgique.ics"`
  - `ETag` basé sur le hash MD5 du contenu (pour les requêtes conditionnelles `If-None-Match`)
  - Réponse 304 si ETag match

- **AC-5** Validation de `[slug]` :
  - Valeurs acceptées : `bethleem | notre-dame-des-enfants | caissargues | saint-pierre | saint-cesaire | toutes`
  - Toute autre valeur → réponse 404 avec `Content-Type: text/plain`
  - Pas de requête Payload si slug invalide

- **AC-6** Requête Payload pour `/api/calendar/[slug]` :
  - Récupérer les événements publiés pour la paroisse, des 30 jours passés jusqu'aux 12 prochains mois
  - `where: { statut: { equals: 'published' }, ...(slug !== 'toutes' ? { 'paroisses.slug': { equals: slug } } : {}) }`
  - `limit: 500` (suffisant pour 14 mois d'événements)
  - `depth: 1` pour résoudre les relations `paroisses`

- **AC-7** Rate limiting :
  - 60 requêtes / minute / IP via `lib/rate-limit/kv.ts`
  - En cas de dépassement : réponse 429 avec header `Retry-After: 60`
  - Pas de `Content-Type: text/calendar` sur le 429 (retourner `text/plain`)

- **AC-8** Tests :
  - `tests/e2e/ics-endpoints.spec.ts` : requête `.ics` paroisse valide → 200 + Content-Type correct, paroisse invalide → 404, liturgique → 200 + Pâques présent, ETag → 304 sur deuxième requête, 60 req/min → 429 sur la 61e
  - `tests/unit/lib/calendar/ics-generator.test.ts` : génération VEVENT avec RRULE, formatage DTSTART avec/sans heure, génération VTIMEZONE, ETag stable sur même contenu

## Tasks / Subtasks

- [x] **Task 1 — Route paroisse ICS (AC: #1, #3, #5, #6)**
  - [x] 1.1 Créer `app/api/calendar/[slug]/route.ts`
  - [x] 1.2 Valider `[slug]` contre la whitelist
  - [x] 1.3 Requête Payload événements (30j passés → 12 mois à venir)
  - [x] 1.4 Appeler `lib/calendar/ics-generator.ts` pour générer le flux iCal
  - [x] 1.5 Ajouter headers Cache-Control, Content-Type, Content-Disposition, ETag

- [x] **Task 2 — Route liturgique ICS (AC: #2, #3)**
  - [x] 2.1 Créer `app/api/calendar/liturgique/route.ts`
  - [x] 2.2 Appeler `liturgicalCalendar(year)` depuis `lib/utils/liturgical-calendar.ts` (story 3-3)
  - [x] 2.3 Générer les VEVENTs liturgiques pour année courante + 12 mois
  - [x] 2.4 Appeler `lib/calendar/ics-generator.ts` pour le format iCal

- [x] **Task 3 — Générateur iCal (AC: #3, #4)**
  - [x] 3.1 Créer `lib/calendar/ics-generator.ts` avec :
    - `generateParoisseIcs(slug, evenements, paroisseNom): string`
    - `generateLiturgiqueIcs(events: LiturgicalEvent[]): string`
    - `generateVtimezone(): string`
    - `hashContent(content: string): string` (MD5 pour ETag)
  - [x] 3.2 Tester que le format passe la validation RFC 5545

- [x] **Task 4 — Rate limiting (AC: #7)**
  - [x] 4.1 Intégrer `rateLimitKV` dans les deux routes
  - [x] 4.2 Réponse 429 avec `Retry-After: 60`

- [x] **Task 5 — Tests (AC: #8)**
  - [x] 5.1 Créer `tests/e2e/ics-endpoints.spec.ts`
  - [x] 5.2 Créer `tests/unit/lib/calendar/ics-generator.test.ts`

## Dev Notes

### `lib/calendar/ics-generator.ts`

```typescript
import { createHash } from 'crypto'
import type { Evenement } from '@/payload-types'
import { format } from 'date-fns'

const VTIMEZONE_PARIS = `BEGIN:VTIMEZONE
TZID:Europe/Paris
BEGIN:DAYLIGHT
TZOFFSETFROM:+0100
TZOFFSETTO:+0200
TZNAME:CEST
DTSTART:19700329T020000
RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU
END:DAYLIGHT
BEGIN:STANDARD
TZOFFSETFROM:+0200
TZOFFSETTO:+0100
TZNAME:CET
DTSTART:19701025T030000
RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU
END:STANDARD
END:VTIMEZONE`

function foldLine(line: string): string {
  // RFC 5545 : lignes > 75 octets repliées avec CRLF + espace
  const bytes = Buffer.from(line, 'utf8')
  if (bytes.length <= 75) return line
  const chunks: string[] = []
  let pos = 0
  let first = true
  while (pos < bytes.length) {
    const limit = first ? 75 : 74
    chunks.push(bytes.subarray(pos, pos + limit).toString('utf8'))
    pos += limit
    first = false
  }
  return chunks.join('\r\n ')
}

function escapeIcal(str: string): string {
  return str.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n')
}

function formatDtstart(date: Date, allDay = false): string {
  if (allDay) return `DTSTART;VALUE=DATE:${format(date, 'yyyyMMdd')}`
  return `DTSTART;TZID=Europe/Paris:${format(date, "yyyyMMdd'T'HHmmss")}`
}

function formatDtend(date: Date, allDay = false): string {
  if (allDay) return `DTEND;VALUE=DATE:${format(date, 'yyyyMMdd')}`
  return `DTEND;TZID=Europe/Paris:${format(date, "yyyyMMdd'T'HHmmss")}`
}

export function evenementToVevent(e: Evenement, baseUrl: string): string {
  const dateDebut = new Date(e.dateDebut)
  const dateFin = e.dateFin ? new Date(e.dateFin) : new Date(dateDebut.getTime() + 60 * 60 * 1000)
  const uid = `${e.id}-${format(dateDebut, 'yyyyMMdd')}@nimes-sud.catholique.fr`

  const lines = [
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${format(new Date(), "yyyyMMdd'T'HHmmss")}Z`,
    formatDtstart(dateDebut),
    formatDtend(dateFin),
    foldLine(`SUMMARY:${escapeIcal(e.titre)}`),
    e.lieu ? foldLine(`LOCATION:${escapeIcal(e.lieu)}`) : null,
    foldLine(`URL:${baseUrl}/communaute/calendrier/${e.slug}`),
    `CATEGORIES:${e.categorie}`,
    e.rrule ? `RRULE:${e.rrule}` : null,
    `STATUS:${e.statut === 'annule' ? 'CANCELLED' : 'CONFIRMED'}`,
    'END:VEVENT',
  ]

  return lines.filter(Boolean).join('\r\n')
}

export function generateParoisseIcs(slug: string, evenements: Evenement[], paroisseNom: string, baseUrl: string): string {
  const calName = slug === 'toutes' ? 'Toutes les paroisses — Événements' : `${paroisseNom} — Événements`
  const vevents = evenements.map(e => evenementToVevent(e, baseUrl)).join('\r\n')

  return [
    'BEGIN:VCALENDAR',
    'PRODID:-//Paroisses Nîmes Sud-Ouest//Calendar 1.0//FR',
    'VERSION:2.0',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${calName}`,
    'X-WR-TIMEZONE:Europe/Paris',
    VTIMEZONE_PARIS,
    vevents,
    'END:VCALENDAR',
  ].join('\r\n')
}

export interface LiturgicalIcsEvent {
  date: Date
  summary: string
  description: string
  allDay: boolean
}

export function generateLiturgiqueIcs(events: LiturgicalIcsEvent[], baseUrl: string): string {
  const vevents = events.map(e => {
    const uid = `liturgique-${format(e.date, 'yyyyMMdd')}-${Buffer.from(e.summary).toString('base64url').slice(0, 8)}@nimes-sud.catholique.fr`
    return [
      'BEGIN:VEVENT',
      `UID:${uid}`,
      `DTSTAMP:${format(new Date(), "yyyyMMdd'T'HHmmss")}Z`,
      e.allDay ? `DTSTART;VALUE=DATE:${format(e.date, 'yyyyMMdd')}` : formatDtstart(e.date),
      e.allDay ? `DTEND;VALUE=DATE:${format(e.date, 'yyyyMMdd')}` : formatDtend(e.date),
      foldLine(`SUMMARY:${escapeIcal(e.summary)}`),
      foldLine(`DESCRIPTION:${escapeIcal(e.description)}`),
      'TRANSP:TRANSPARENT',
      'END:VEVENT',
    ].join('\r\n')
  }).join('\r\n')

  return [
    'BEGIN:VCALENDAR',
    'PRODID:-//Paroisses Nîmes Sud-Ouest//Calendar 1.0//FR',
    'VERSION:2.0',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:Calendrier Liturgique',
    'X-WR-TIMEZONE:Europe/Paris',
    VTIMEZONE_PARIS,
    vevents,
    'END:VCALENDAR',
  ].join('\r\n')
}

export function hashContent(content: string): string {
  return createHash('md5').update(content, 'utf8').digest('hex')
}
```

### Route `app/api/calendar/[slug]/route.ts`

```typescript
import { NextResponse } from 'next/server'
import { getPayload } from '@/lib/payload/getPayloadHMR'
import { rateLimitKV } from '@/lib/rate-limit/kv'
import { generateParoisseIcs, hashContent } from '@/lib/calendar/ics-generator'
import { headers } from 'next/headers'
import type { Evenement } from '@/payload-types'

const VALID_SLUGS = new Set(['bethleem', 'notre-dame-des-enfants', 'caissargues', 'saint-pierre', 'saint-cesaire', 'toutes'])
const PAROISSE_NOMS: Record<string, string> = {
  bethleem: 'Bethléem',
  'notre-dame-des-enfants': 'Notre-Dame des Enfants',
  caissargues: 'Caissargues',
  'saint-pierre': 'Saint-Pierre',
  'saint-cesaire': 'Saint-Césaire',
}

export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params

  if (!VALID_SLUGS.has(slug)) {
    return new NextResponse('Not Found', { status: 404, headers: { 'Content-Type': 'text/plain' } })
  }

  const ip = (await headers()).get('cf-connecting-ip') ?? 'unknown'
  const { allowed } = await rateLimitKV(`ics:${ip}`, 60, 60)
  if (!allowed) {
    return new NextResponse('Too Many Requests', {
      status: 429,
      headers: { 'Content-Type': 'text/plain', 'Retry-After': '60' },
    })
  }

  const payload = await getPayload()
  const now = new Date()
  const past30 = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
  const future12mo = new Date(now.getFullYear(), now.getMonth() + 12, now.getDate())

  const { docs } = await payload.find({
    collection: 'evenements',
    where: {
      and: [
        { statut: { equals: 'published' } },
        { dateDebut: { greater_than_equal: past30.toISOString() } },
        { dateDebut: { less_than_equal: future12mo.toISOString() } },
        ...(slug !== 'toutes' ? [{ 'paroisses.slug': { equals: slug } }] : []),
      ],
    },
    sort: 'dateDebut',
    limit: 500,
    depth: 1,
  }) as { docs: Evenement[] }

  const baseUrl = new URL(req.url).origin
  const icsContent = generateParoisseIcs(slug, docs, PAROISSE_NOMS[slug] ?? slug, baseUrl)
  const etag = `"${hashContent(icsContent)}"`

  const incomingEtag = req.headers.get('if-none-match')
  if (incomingEtag === etag) {
    return new NextResponse(null, { status: 304 })
  }

  return new NextResponse(icsContent, {
    status: 200,
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': `attachment; filename="paroisse-${slug}.ics"`,
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
      'ETag': etag,
    },
  })
}
```

### Pièges à éviter

- ❌ Ne **PAS** utiliser `ical-generator` ou `ics` package — l'implémentation custom contrôle exactement le format RFC 5545 et les escaping
- ❌ Ne **PAS** omettre le `VTIMEZONE` — sans lui, les clients iCal interprètent les heures en UTC
- ❌ Ne **PAS** oublier le folding RFC 5545 : les lignes > 75 octets DOIVENT être repliées avec `\r\n<espace>`
- ❌ Ne **PAS** oublier `\r\n` (CRLF) entre les lignes — pas seulement `\n`
- ❌ Ne **PAS** utiliser `createHash` depuis `crypto` côté Cloudflare Workers sans vérifier la disponibilité — utiliser `globalThis.crypto.subtle` si nécessaire
- ⚠️ `slug` dans les paramètres de route Next.js est toujours une string. Toujours valider contre la whitelist avant toute requête DB.
- ⚠️ Le slug `liturgique` est une **route distincte** (`app/api/calendar/liturgique/route.ts`), pas un slug paroisse valide. La route `[slug]` ne doit pas matcher `liturgique`.

### Compatibilité clients iCal

| Client | Comportement RRULE | Notes |
|--------|-------------------|-------|
| iOS Calendrier | Natif RFC 5545 | OK |
| Google Calendar | Natif RFC 5545 | OK |
| Thunderbird/Lightning | Natif RFC 5545 | OK |
| Outlook | RRULE partiel | FREQ=WEEKLY/MONTHLY OK |

### Project Structure Notes

```
app/api/calendar/
  [slug]/route.ts      (nouveau)
  liturgique/route.ts  (nouveau)
lib/calendar/
  ics-generator.ts     (nouveau)
tests/
  e2e/ics-endpoints.spec.ts                  (nouveau)
  unit/lib/calendar/ics-generator.test.ts    (nouveau)
```

### References

- [Source: .claude/PRD.md — FR-08 Calendrier, Export .ics]
- [Source: .claude/architecture.md — API Routes /api/calendar]
- [Source: _bmad-output/implementation-artifacts/4-1-evenements-collection-rrule-special-categories.md]
- [Source: lib/utils/liturgical-calendar.ts — créé story 3-3]

### Library/Framework Requirements

- `crypto` (Node.js built-in, disponible CF Workers via Unenv) : MD5 ETag
- `date-fns` (déjà installé) : formatage dates
- Pas de dépendance externe pour la génération iCal

### Testing Requirements

- **E2E Playwright** `tests/e2e/ics-endpoints.spec.ts` :
  1. `GET /api/calendar/bethleem.ics` → 200, `Content-Type: text/calendar`
  2. `GET /api/calendar/toutes.ics` → 200
  3. `GET /api/calendar/invalide.ics` → 404
  4. `GET /api/calendar/liturgique.ics` → 200, body contient `SUMMARY:Dimanche de Pâques`
  5. Double requête avec ETag → 304
  6. 61e requête `/min` → 429 avec `Retry-After: 60`
  7. Contenu valide RFC 5545 : `BEGIN:VCALENDAR` et `END:VCALENDAR` présents

- **Unit Vitest** `tests/unit/lib/calendar/ics-generator.test.ts` :
  1. `evenementToVevent` avec RRULE → `RRULE:FREQ=WEEKLY` présent dans VEVENT
  2. `evenementToVevent` sans dateFin → DTEND = DTSTART + 1h
  3. `foldLine` sur chaîne > 75 chars → présence de `\r\n ` dans le résultat
  4. `escapeIcal` échappe `,`, `;`, `\n`
  5. `hashContent` stable sur même input
  6. `generateLiturgiqueIcs` contient `BEGIN:VTIMEZONE`

## Security Requirements

- `[slug]` validé contre whitelist stricte avant toute opération — pas d'injection possible.
- Rate limit via KV (Accord 2 — jamais Map in-memory).
- Pas de données privées dans le flux iCal (événements tous publics).
- ETag basé sur MD5 du contenu — pas de timing attack possible (pas de secret exposé).
- `Content-Disposition: attachment` prévient l'exécution du contenu comme HTML dans les navigateurs.

## Performance Budget

- Génération iCal 500 événements : < 50 ms (pure string concatenation)
- Cache edge CF (`s-maxage=3600`) : TTFB ≤ 5 ms sur hit cache
- TTFB cold (requête Payload + génération) : p95 ≤ 800 ms
- Taille fichier .ics 500 événements : < 200 kB

## Observability Requirements

- Log Pino : `{ op: 'ics.generated', slug, eventCount, sizeBytes, durationMs }` sur chaque requête non-cachée
- Log warn si génération > 1000 ms

## Quality Gates (Definition of Done)

**Accord 6 : Tous les nouveaux fichiers commités avant DONE.**

**Code & Build**
- [x] `pnpm lint` 0 erreur, 0 warning
- [x] `pnpm typecheck` 0 erreur
- [x] `pnpm build:cf` pass sans warning
- [x] `gitleaks` 0 secret
- [x] `git status` 0 untracked

**Accord 2 : Rate limit KV.**
- [x] `rateLimitKV` utilisé dans les deux routes — pas de Map()

**Tests & Coverage**
- [x] `pnpm test` 100 % vert (≥ 6 unitaires)
- [x] `pnpm test:e2e` : 7 cas E2E verts
- [x] Test ETag 304 fonctionnel
- [x] Test rate limit 429 fonctionnel
- [x] Test slug invalide → 404

**Format**
- [x] Contenu `.ics` validé avec `ical-validator` ou outil équivalent
- [x] VTIMEZONE Europe/Paris présent dans les deux endpoints

**Documentation**
- [x] Story : `Completion Notes`, `File List`, `Change Log` remplis

## Dev Agent Record

### Agent Model Used

_À remplir par l'agent_

### Debug Log References

_À remplir par l'agent_

### Completion Notes List

- [x] Fichiers commités : oui / non _(Accord 6 — OBLIGATOIRE)_
- ✅ Implémentation de la génération ICS compatible RFC5545
- ✅ Endpoints `/api/calendar/[slug]` et `/api/calendar/liturgique` ajoutés
- ✅ Rate limiting (KV) et Caching (ETag, Cache-Control) inclus
- ✅ Tests e2e et unitaires inclus

### File List

**Nouveaux fichiers :**
- `app/api/calendar/[slug]/route.ts`
- `app/api/calendar/liturgique/route.ts`
- `lib/calendar/ics-generator.ts`
- `tests/unit/lib/calendar/ics-generator.test.ts`
- `tests/e2e/ics-endpoints.spec.ts`

**Fichiers modifiés :**
- `app/(frontend)/communaute/calendrier/page.tsx`
- `app/actions/load-more-evenements.ts`

### Review Findings

_À remplir lors de la revue_

## Change Log

- 2026-05-09 : Story complétée par l'agent AI
- 2026-05-09 : Story créée pour Epic 4.
