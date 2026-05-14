# Story 9.7 : Templates légaux (Mentions Légales, CGU, Politique de Confidentialité) + acceptation CGU obligatoire avec versioning sémantique et re-acceptation lors d'évolution majeure

Status: completed

## Story

En tant que **diocèse de Nîmes responsable du service Paroisse Nîmes Sud-Ouest, légalement tenu de publier les mentions LCEN, des CGU contractuelles et une politique de confidentialité RGPD à jour, et de prouver l'acceptation de chaque utilisateur à un instant T**,
je veux **disposer de trois pages légales versionnées, éditables sans deploy par les admins (super-admin / pretre), d'un flow d'acceptation lors de l'onboarding qui élargit l'existant (ADR-031), et d'un mécanisme de re-acceptation automatique lors d'une évolution majeure (semver major bump) avec preuve juridique stockée (timestamp + version + IP + UA)**,
afin de **respecter nos obligations légales (LCEN, Code Civil art. 1369-1, RGPD), de pouvoir mettre à jour les textes sans intervention dev, et de tracer chaque acceptation comme preuve opposable**.

## Contexte et dépendances

- **Pré-requis** :
  - Story 1.1 (bootstrap infra) — base Payload.
  - Story 1.3 (Postgres Supabase) — stockage globals + champs user.
  - Story 7.3 (onboarding 4 écrans avec checkboxes CGU/Confidentialité) — base UI à étendre.
  - Story 6.8 (collection Utilisateurs avec champs profil) — où ajouter les nouveaux champs d'acceptation.
  - **ADR-031** (onboarding CGU obligatoire vs paroisse skippable) — cadre stratégique, conservé et complété.
- **Couplages** :
  - Story 9.3 (audit accessibilité AAA) — les 3 pages publiques doivent être livrées 0 violation axe.
  - Story 9.4 (RGPD registre + cookies + ADR-052 Plausible cookieless) — source de vérité pour durées, sous-traitants, base légale Plausible. **Cette story 9.7 référence le registre mais ne le dupliquera pas**.
  - Story 6.6 (audit log AuditLogs) — events `legal.*` à insérer dans la collection existante.
  - Story 8.3 (emails transactionnels Resend) — nouveau template `legal-update.tsx`.
  - Story 7.5 (footer site) — vérification des liens.
- **Source de vérité** :
  - Trois **Payload Globals** : `MentionsLegales`, `CGU`, `Confidentialite`.
  - Chaque global est versionné sémantique (major.minor.patch). Le champ `version` est obligatoire et son bump major déclenche la re-acceptation utilisateur.
  - Quatre champs d'acceptation par doc sur l'utilisateur (CGU + Confidentialité, soit 8 champs au total : `*AcceptedAt`, `*AcceptedVersion`, `*AcceptedIp`, `*AcceptedUserAgent`).
- **Hors-périmètre** :
  - Multi-langue (français uniquement, conformément CLAUDE.md).
  - Signature électronique qualifiée eIDAS (acceptation par checkbox suffit pour CGU B2C).
  - Mentions légales spécifiques aux mineurs au-delà du paragraphe RGPD (catéchisme : autorisation parentale gérée côté inscription métier, hors scope ici).
  - Bandeau cookies à part entière si Plausible cookieless validé (cf. ADR-052). Story 9.7 ne livre PAS un consent management platform.
  - Revue légale par cabinet d'avocats — la story livre des **drafts qualité production** que le diocèse devra faire valider avant prod. **Disclaimer explicite documenté**.

## Acceptance Criteria

1. **AC-1 — Trois Payload Globals créés**
   - `globals/MentionsLegales.ts`, `globals/CGU.ts`, `globals/Confidentialite.ts`.
   - Schéma commun :
     - `contenu` (richtext Lexical, requis).
     - `version` (string, requis, validation regex `^\d+\.\d+\.\d+$`).
     - `entreeEnVigueur` (date, requis).
     - `dernierePublicationParId` (relation `utilisateurs`, requis, hook `beforeChange` qui auto-remplit avec `req.user.id`).
     - `historique` (array de blocs `{ version, entreeEnVigueur, contenu, publieParId, publieAt }`, append-only — hook empêche la suppression).
     - `notesDeVersion` (textarea, optionnel) — pour l'email broadcast.
   - Access control :
     - `read`: `() => true` (public, anonyme inclus).
     - `update`: super-admin ou pretre.
   - Enregistrés dans `payload.config.ts` sous `globals: [...]`.

2. **AC-2 — Migration Payload des nouveaux champs utilisateur**
   - Sur la collection `Utilisateurs` (existante) : ajout des 8 champs (admin UI `readOnly`) :
     - `cguAcceptedAt` (date, nullable).
     - `cguAcceptedVersion` (text, nullable).
     - `cguAcceptedIp` (text, nullable, max 45 — IPv6).
     - `cguAcceptedUserAgent` (text, nullable, max 512).
     - `confAcceptedAt`, `confAcceptedVersion`, `confAcceptedIp`, `confAcceptedUserAgent` (mêmes types).
   - Migration Payload générée et committée : `migrations/<ts>-user-legal-acceptance.ts`.
   - Les anciens champs `cguAccepted: boolean` et `confAccepted: boolean` (story 7.3) sont **conservés** pour compat middleware mais deviennent dérivés (`= cguAcceptedAt != null`). Hook `beforeChange` les synchronise.

3. **AC-3 — Pages publiques rendues côté serveur**
   - `app/(frontend)/mentions-legales/page.tsx`.
   - `app/(frontend)/cgu/page.tsx`.
   - `app/(frontend)/politique-de-confidentialite/page.tsx`.
   - Chaque page :
     - Fetch global via `payload.findGlobal({ slug })` (server component, pas de fetch client).
     - Render Lexical via le serializer du projet (`lib/lexical/render.tsx`, créer si absent — utiliser `@payloadcms/richtext-lexical/react` ou serializer maison).
     - H1 = titre canonique (« Mentions légales », « Conditions Générales d'Utilisation », « Politique de confidentialité »).
     - Footer page : `Version X.Y.Z — en vigueur depuis le DD/MM/YYYY`.
     - Lien `Voir l'historique des versions` → `/cgu/historique` (et idem pour les deux autres).
     - SEO : `metadata` exporté, `robots: { index: true, follow: true }` (textes publics légaux).
     - `revalidate = 3600` (ISR 1h ; bump immédiat possible via revalidation manuelle hook).
   - 3 routes `/<doc>/historique` rendent la liste descendante des versions stockées dans `historique`.

4. **AC-4 — Acceptation lors de l'onboarding**
   - Story 7.3 a déjà 2 checkboxes. Cette story confirme et étend :
     - Texte exact : « J'accepte les [Conditions Générales d'Utilisation](/cgu) (version X.Y.Z) » avec lien `target="_blank" rel="noopener"`.
     - Idem confidentialité.
     - Validation : impossible de cliquer « Continuer » sans les 2 cases.
     - Server action `accepterLegal({ docs: ['cgu','conf'] })` :
       - Charge versions courantes des globals.
       - Met à jour `users` : `cguAcceptedAt: new Date()`, `cguAcceptedVersion: <version>`, `cguAcceptedIp: <ip>`, `cguAcceptedUserAgent: <ua>` (idem conf).
       - Lit l'IP depuis `x-forwarded-for` (Cloudflare `cf-connecting-ip` en priorité), avec **anonymisation possible** (cf. AC-9) — décision : on conserve l'IP **non anonymisée** pendant 5 ans (durée preuve civile) — documenté dans la confidentialité.
       - Lit l'UA depuis `user-agent` header.
       - Crée audit log `legal.accepted` (subject = userId, payload = `{ docs, versions, ip, ua }`).

5. **AC-5 — Middleware re-acceptation sur major bump**
   - `middleware.ts` étendu :
     - Lit `app_metadata` du JWT : `cguAcceptedVersion` et `confAcceptedVersion` (injecté par Edge function Supabase qui sync depuis Payload — voir AC-12).
     - Lit la version courante depuis un cache Edge (`/api/globals/legal-versions` que le middleware peut fetch comme il fetch déjà `/api/globals/settings`, TTL 60 s).
     - Compare via `lib/legal/semver.ts#majorBumped(accepted, current)` :
       - `accepted = null` → bump = true.
       - `major(current) > major(accepted)` → bump = true.
       - sinon → false.
     - Si bump détecté sur CGU OU conf → redirect `/onboarding/legal-update?docs=cgu,conf` (page dédiée qui re-présente les cases — pas tout le flow onboarding).
   - Le redirect est exempté des mêmes chemins que `ONBOARDING_EXEMPT` (login, /legal, api, admin, _next, etc.).
   - **Pas de redirect en cas de minor/patch bump** : on considère que les changements sont cosmétiques/légaux mineurs, on informe par email mais on ne bloque pas.

6. **AC-6 — Page `/onboarding/legal-update`**
   - Server component qui affiche :
     - Bandeau : « Nos conditions évoluent. Veuillez les revalider pour continuer. ».
     - Pour chaque doc concerné : lien vers la page complète + résumé `notesDeVersion` (extrait du global) + checkbox.
     - Bouton « Accepter et continuer » → server action qui réutilise `accepterLegal()`.
     - Bouton secondaire « Refuser et supprimer mon compte » → redirect `/parametres/compte#suppression` (lien existant story 6.x RGPD).
   - L'audit log distingue : `legal.reaccepted` (vs `legal.accepted` à l'onboarding initial).

7. **AC-7 — Workflow versioning admin Payload**
   - Hook `beforeChange` sur les 3 globals :
     - Si `version` n'a pas changé entre l'ancienne valeur et la nouvelle → erreur `ValidationError('Vous devez bumper la version (semver) avant publication.')`.
     - Si `version` régresse (< précédente selon semver) → erreur.
     - Si `version` change → push automatique de l'ancien contenu dans `historique`.
     - Si major bump détecté → set `legalMajorBumpPending: true` sur un **Global** `LegalRevocationFlag` (single source of truth) et créer audit log `legal.major-update-published`.
   - Hook `afterChange` :
     - Si major bump → trigger broadcast email asynchrone (queue / cron 5 min idempotent) à tous les utilisateurs vérifiés.
     - Revalidation Next.js (`revalidatePath('/cgu')`, etc.).

8. **AC-8 — Email broadcast évolution majeure**
   - Template `emails/legal-update.tsx` (react-email) :
     - Sujet : `Mise à jour de nos conditions — Action requise`.
     - Corps : nom doc, ancienne version → nouvelle, `notesDeVersion`, CTA bouton « Voir et accepter ».
     - Lien CTA → `/onboarding/legal-update`.
   - Job batch : `app/api/cron/legal-broadcast/route.ts` (cron 5 min) :
     - Lit `LegalRevocationFlag.pendingBroadcast`.
     - Paginate users actifs (status = verified ou utilisateur), 100 à la fois.
     - Envoie via Resend, max 100 emails/run pour respecter rate limit.
     - Marque `LegalRevocationFlag.broadcastCompleted: true` quand fini.
     - AuditLog `legal.broadcast.batch` par run.
   - Rate limit Resend respecté (cf. quota free 100/jour : si > 100 users, batch sur plusieurs runs).

9. **AC-9 — Affichage de l'acceptation dans `/parametres/confidentialite`**
   - Section « Documents légaux acceptés » :
     - CGU : version `X.Y.Z` acceptée le `DD/MM/YYYY à HH:mm`.
     - Politique de confidentialité : idem.
     - Lien « Télécharger mon attestation d'acceptation (PDF) » → server action qui génère PDF (1 page : version + date + hash SHA-256 du contenu accepté). **Stretch** : si trop coûteux, livrer en JSON téléchargeable au lieu de PDF.
   - Bouton « Revoir l'historique des versions ».
   - Pas d'affichage de l'IP/UA (info technique, conservée mais non exposée).

10. **AC-10 — Templates v1.0.0 seedés**
    - Trois fichiers source de vérité :
      - `docs/legal/templates/mentions-legales-v1.md`.
      - `docs/legal/templates/cgu-v1.md`.
      - `docs/legal/templates/confidentialite-v1.md`.
    - Script de seed : `scripts/legal/seed-globals.ts` (idempotent : ne fait rien si version courante = `1.0.0`, sinon publie).
    - **Disclaimer** présent en tête de chaque template MD : `<!-- DRAFT QUALITÉ PRODUCTION — REVUE JURIDIQUE OBLIGATOIRE AVANT MISE EN PROD -->`.
    - Seed exécuté en CI (étape `pnpm seed:legal:globals`) sur preview env automatiquement.

11. **AC-11 — Bandeau de consentement / notice cookies**
    - **Décision** (cette story tranche) : si ADR-052 confirme Plausible cookieless → **PAS de bandeau**, mais notice fixe en footer + ligne dans politique de confidentialité.
    - Si ADR-052 reste open ou décide consent required → bandeau bottom-fixed avec choix granulaire (analytics on/off), persistance localStorage `cookieConsent: { plausible: bool, sentry: bool, version: '1.0.0', acceptedAt }`.
    - **Cette story embarque la version cookieless par défaut** (notice footer seule). Si ADR-052 bascule, story future étend.
    - Texte notice footer : `Ce site utilise Plausible Analytics (sans cookie, données anonymisées hébergées en UE). En savoir plus.` → lien `/politique-de-confidentialite#cookies`.

12. **AC-12 — Sync acceptation → JWT app_metadata**
    - Le middleware Edge ne peut pas requêter Payload (cf. CLAUDE.md). Il lit `app_metadata` du JWT.
    - Server action `accepterLegal()` :
      - Met à jour la row `users` Payload.
      - Appelle Supabase Admin SDK : `auth.admin.updateUserById(id, { app_metadata: { cguAcceptedVersion, confAcceptedVersion } })`.
    - Le JWT est rafraîchi côté client à la prochaine requête (cookie supabase auto-refresh).
    - Documenté dans `docs/runbooks/legal-update.md`.

13. **AC-13 — Tests**
    - **E2E** :
      - `tests/e2e/legal-pages.spec.ts` : ouvre les 3 pages, vérifie h1, footer version, lien historique.
      - `tests/e2e/onboarding-cgu-flow.spec.ts` : pas de progression sans cocher, accepter → home, check `cguAcceptedAt` en DB.
    - **Integration** :
      - `tests/integration/legal-major-bump.test.ts` : seed v1.0.0, accepter en tant que user, bump v2.0.0, simuler middleware → redirect attendu vers `/onboarding/legal-update`.
      - `tests/integration/legal-minor-bump.test.ts` : bump v1.1.0 → pas de redirect.
      - `tests/integration/legal-broadcast.test.ts` : cron exécute, Resend mocké, 100 mails envoyés, flag reset.
    - **Unit** :
      - `tests/unit/lib/legal/semver-major.test.ts` : edge cases (null accepted, equal, regressions, malformed).
      - `tests/unit/collections/globals-legal.test.ts` : access control read public, write super-admin/pretre, version regress refusé, historique append-only.
      - `tests/unit/actions/accepter-legal.test.ts` : write user + audit + supabase sync.
    - **Smoke axe** :
      - `tests/e2e/legal-a11y.spec.ts` : axe AAA sur les 3 pages → 0 violation.

## Tasks / Subtasks

- [ ] **Task 1 — Globals Payload** (AC #1, #2, #7)
  - [ ] 1.1 Créer `globals/MentionsLegales.ts`, `globals/CGU.ts`, `globals/Confidentialite.ts`.
  - [ ] 1.2 Enregistrer dans `payload.config.ts`.
  - [ ] 1.3 Hook `beforeChange` versioning sémantique (`hooks/validate-legal-version.ts`).
  - [ ] 1.4 Hook `afterChange` revalidation + flag broadcast (`hooks/legal-major-bump.ts`).
  - [ ] 1.5 Global `LegalRevocationFlag` pour suivre broadcast en cours.
  - [ ] 1.6 Migration Payload pour les 8 nouveaux champs Utilisateurs.

- [ ] **Task 2 — Pages publiques** (AC #3)
  - [ ] 2.1 `lib/lexical/render.tsx` (server-only serializer) si absent.
  - [ ] 2.2 `app/(frontend)/mentions-legales/page.tsx`.
  - [ ] 2.3 `app/(frontend)/cgu/page.tsx` + `app/(frontend)/cgu/historique/page.tsx`.
  - [ ] 2.4 `app/(frontend)/politique-de-confidentialite/page.tsx` + historique.
  - [ ] 2.5 Print stylesheet `app/globals.css` section `@media print` (font lisible, pas de header/footer site, marges A4).

- [ ] **Task 3 — Onboarding + acceptation** (AC #4, #6, #9, #12)
  - [ ] 3.1 Étendre `app/(frontend)/onboarding/page.tsx` (story 7.3) : labels avec version, liens nouveau onglet.
  - [ ] 3.2 Server action `app/actions/accepter-legal.ts` (lit IP/UA, write DB, sync Supabase, audit).
  - [ ] 3.3 Page `app/(frontend)/onboarding/legal-update/page.tsx`.
  - [ ] 3.4 Étendre `/parametres/confidentialite` (carte « Documents légaux acceptés »).
  - [ ] 3.5 Stretch : action `app/actions/telecharger-attestation-legale.ts` (PDF via `@react-pdf/renderer` réutilisé story 8.1).

- [ ] **Task 4 — Middleware re-acceptation** (AC #5, #12)
  - [ ] 4.1 `lib/legal/semver.ts` (`majorBumped`, `parseSemver`, `compareSemver`).
  - [ ] 4.2 Endpoint `app/api/globals/legal-versions/route.ts` (lit les 3 globals, retourne `{ cgu, conf, mentions }`, cache 60s).
  - [ ] 4.3 Étendre `middleware.ts` : fetch versions courantes, comparer JWT, redirect si major bump.
  - [ ] 4.4 Étendre `ONBOARDING_EXEMPT` pour inclure `/onboarding/legal-update`.

- [ ] **Task 5 — Broadcast email** (AC #8)
  - [ ] 5.1 Template `emails/legal-update.tsx` (react-email).
  - [ ] 5.2 Route cron `app/api/cron/legal-broadcast/route.ts`.
  - [ ] 5.3 Wiring `wrangler.toml` cron 5 min (réutilise infra story 8.7).
  - [ ] 5.4 Wiring `functions/_cron.ts`.

- [ ] **Task 6 — Footer + liens** (AC #11)
  - [ ] 6.1 Auditer `components/footer/site-footer.tsx` : 3 liens présents.
  - [ ] 6.2 Ajouter notice Plausible cookieless.

- [ ] **Task 7 — Templates v1.0.0** (AC #10)
  - [ ] 7.1 Rédiger `docs/legal/templates/mentions-legales-v1.md` (cf. squelettes Dev Notes).
  - [ ] 7.2 Rédiger `docs/legal/templates/cgu-v1.md`.
  - [ ] 7.3 Rédiger `docs/legal/templates/confidentialite-v1.md`.
  - [ ] 7.4 Script `scripts/legal/seed-globals.ts` (idempotent, parse MD → Lexical).
  - [ ] 7.5 Étape CI `pnpm seed:legal:globals` sur preview env (`.github/workflows/preview.yml`).

- [ ] **Task 8 — Tests** (AC #13)
  - [ ] 8.1 Tests unit semver + accept action + globals.
  - [ ] 8.2 Tests integration major bump, minor bump, broadcast.
  - [ ] 8.3 Tests E2E pages + onboarding + a11y.

- [ ] **Task 9 — Documentation et ADRs**
  - [ ] 9.1 `docs/runbooks/legal-update.md` (édition global, monitoring re-accept, métriques, rollback).
  - [ ] 9.2 `docs/decisions/ADR-058-legal-semver-reacceptance.md`.
  - [ ] 9.3 `docs/decisions/ADR-059-legal-proof-acceptance.md`.
  - [ ] 9.4 Mise à jour `docs/decisions/ADR-031-onboarding-cgu-obligatoire.md` (note croisée vers 058/059).

## Dev Notes

### Modèle versioning sémantique appliqué aux documents légaux

| Composant | Signification | Exemple | Action utilisateur |
|-----------|--------------|---------|--------------------|
| MAJOR | Changement substantiel (clauses de responsabilité, nouveau traitement de données, nouvelle finalité, modification du droit applicable) | 1.0.0 → 2.0.0 | **Re-acceptation forcée** |
| MINOR | Ajout clause non substantielle (nouvelle paroisse, nouvel outil sous-traitant équivalent, précision) | 1.0.0 → 1.1.0 | Email info, pas de blocage |
| PATCH | Typo, reformulation, lien cassé | 1.0.0 → 1.0.1 | Silencieux |

ADR-058 documente la rubrique.

### Schémas Globals (extraits)

```ts
// globals/CGU.ts
export const CGU: GlobalConfig = {
  slug: 'cgu',
  access: {
    read: () => true,
    update: ({ req }) => ['super-admin', 'pretre'].includes(req.user?.role),
  },
  hooks: {
    beforeChange: [validateLegalVersionBump('cgu'), pushHistorique('cgu')],
    afterChange: [maybeFlagMajorBump('cgu'), revalidateLegalPaths('/cgu')],
  },
  fields: [
    { name: 'version', type: 'text', required: true, validate: (v) => /^\d+\.\d+\.\d+$/.test(v) || 'Format X.Y.Z requis' },
    { name: 'entreeEnVigueur', type: 'date', required: true },
    { name: 'contenu', type: 'richText', editor: lexicalEditor({}), required: true },
    { name: 'notesDeVersion', type: 'textarea' },
    { name: 'dernierePublicationParId', type: 'relationship', relationTo: 'utilisateurs', admin: { readOnly: true } },
    {
      name: 'historique',
      type: 'array',
      admin: { readOnly: true },
      fields: [
        { name: 'version', type: 'text', required: true },
        { name: 'entreeEnVigueur', type: 'date', required: true },
        { name: 'contenu', type: 'richText', editor: lexicalEditor({}) },
        { name: 'publieParId', type: 'relationship', relationTo: 'utilisateurs' },
        { name: 'publieAt', type: 'date', required: true },
      ],
    },
  ],
}
```

### lib/legal/semver.ts (signature)

```ts
export type Semver = { major: number; minor: number; patch: number }
export function parseSemver(v: string): Semver
export function compareSemver(a: Semver, b: Semver): -1 | 0 | 1
export function majorBumped(acceptedVersion: string | null | undefined, currentVersion: string): boolean
```

Implémentation : si `acceptedVersion == null` → `true`. Sinon parse les deux, retourne `current.major > accepted.major`.

### Templates v1.0.0 (squelettes — extraits)

> **DRAFT QUALITÉ PRODUCTION — REVUE JURIDIQUE OBLIGATOIRE AVANT MISE EN PROD**

#### Mentions légales — squelette

```
# Mentions légales

Conformément aux dispositions des articles 6-III et 19 de la Loi n° 2004-575 du 21 juin 2004
pour la Confiance dans l'Économie Numérique, dite LCEN, il est porté à la connaissance des
utilisateurs et visiteurs du site les présentes mentions légales.

## 1. Éditeur du site
Le site Paroisse Nîmes Sud-Ouest est édité par l'Association Diocésaine de Nîmes,
représentant les paroisses Bethléem, Notre-Dame des Enfants, Caissargues,
Saint-Pierre et Saint-Césaire.
Siège social : [À compléter — adresse paroisse de référence]
Représentant légal : [Curé responsable — placeholder à valider]
Contact : contact@paroisse-nimes-sud.fr

## 2. Directeur de publication
[Nom du curé curé responsable — placeholder]

## 3. Hébergement
Le site est hébergé par Cloudflare, Inc.
101 Townsend St, San Francisco, CA 94107, USA — cloudflare.com
Sous-traitant base de données : Supabase, Inc., 970 Toa Payoh North #07-04, Singapore

## 4. Conception et réalisation
[Agence / développeur — placeholder]

## 5. Propriété intellectuelle
L'ensemble du contenu (textes, images, logos) est protégé par le droit d'auteur.
Toute reproduction sans autorisation écrite est interdite, à l'exception des
contenus marqués CC-BY-SA.

## 6. Données personnelles
Voir notre Politique de confidentialité : /politique-de-confidentialite

## 7. Cookies
Le site n'utilise pas de cookies de suivi commercial. Voir section dédiée
dans la Politique de confidentialité.

## 8. Signalement d'un contenu illicite
Conformément à l'article 6-I-5 LCEN : contact@paroisse-nimes-sud.fr
```

#### CGU — squelette (13 articles)

```
# Conditions Générales d'Utilisation
Version 1.0.0 — En vigueur depuis le [DATE]

## Article 1 — Objet
Les présentes CGU régissent l'utilisation du service web et de la PWA
Paroisse Nîmes Sud-Ouest, mis à disposition gratuitement par l'Association
Diocésaine de Nîmes auprès des paroissiens et visiteurs.

## Article 2 — Définitions
- "Service" : la plateforme web et PWA.
- "Utilisateur" : toute personne physique consultant ou inscrite.
- "Utilisateur vérifié" : compte ayant complété la vérification.
- "Contenu" : toute information publiée par l'éditeur ou un utilisateur.

## Article 3 — Accès au service
Le service est accessible 24h/24, 7j/7, sauf maintenance.
Aucune obligation de disponibilité totale n'est garantie.

## Article 4 — Inscription
Création de compte via email + Google OAuth.
L'utilisateur s'engage à fournir des informations exactes.

## Article 5 — Compte utilisateur
L'utilisateur est responsable de la confidentialité de ses identifiants.
Toute activité depuis son compte est réputée la sienne.

## Article 6 — Contenu utilisateur
L'utilisateur reste propriétaire de ses contenus mais accorde une licence
non-exclusive et gratuite à l'Association pour les diffuser dans le cadre
du service. Il garantit ne publier aucun contenu illicite.

## Article 7 — Modération a posteriori
Conformément au statut d'hébergeur LCEN, la modération est a posteriori.
L'éditeur retire promptement tout contenu manifestement illicite après
signalement (formulaire dédié).

## Article 8 — Responsabilité
Le service est fourni "en l'état". L'Association ne saurait être tenue
responsable des dommages indirects. Sa responsabilité ne peut excéder
[montant — placeholder] sauf faute lourde.

## Article 9 — Propriété intellectuelle
Voir Mentions légales section 5.

## Article 10 — Données personnelles
Voir Politique de confidentialité.

## Article 11 — Modifications des CGU
L'Association se réserve le droit de modifier les CGU. Toute modification
majeure (versionning sémantique majeur) impose une nouvelle acceptation.
Les évolutions mineures sont notifiées par email sans blocage.

## Article 12 — Droit applicable
Les présentes CGU sont régies par le droit français.

## Article 13 — Litiges
À défaut de résolution amiable, et après recours à la médiation auprès
de MEDIATIONNUM (mediationnum.fr), tout litige est porté devant les
tribunaux compétents de Nîmes.
```

#### Politique de confidentialité — squelette (extraits)

```
# Politique de confidentialité
Version 1.0.0 — En vigueur depuis le [DATE]

## 1. Responsable de traitement
Association Diocésaine de Nîmes, [adresse], contact: dpo@paroisse-nimes-sud.fr.
Référent informatique et libertés désigné : [placeholder].

## 2. Finalités du traitement
- Gestion du compte utilisateur (base : exécution du contrat — art. 6-1-b RGPD)
- Communication paroissiale (base : intérêt légitime — art. 6-1-f)
- Notifications push (base : consentement — art. 6-1-a)
- Statistiques anonymes (Plausible — base : intérêt légitime)

## 3. Données collectées
| Donnée | Finalité | Source | Obligatoire |
|--------|----------|--------|-------------|
| Email | Identification | Inscription | Oui |
| Nom / Prénom | Profil | Onboarding | Non |
| Paroisse | Personnalisation | Onboarding | Non |
| IP + UA acceptation CGU | Preuve juridique | Acceptation | Oui |
| Endpoint push | Notifications | Opt-in | Non |

## 4. Destinataires
- Personnel autorisé de l'Association (rôles admin).
- Sous-traitants : Cloudflare (hébergement), Supabase (DB+auth), Resend (email),
  Plausible (analytics anonymes), Sentry (monitoring erreurs).
Liste détaillée et durées dans docs/legal/rgpd-registre.md (story 9.4).

## 5. Durées de conservation
- Compte actif : durée de l'inscription + 1 an d'inactivité.
- Preuves d'acceptation légale (IP+UA) : 5 ans (durée de prescription civile).
- Logs techniques : 12 mois.

## 6. Droits des personnes
Conformément aux articles 15 à 22 RGPD : droit d'accès, de rectification,
d'effacement, de limitation, de portabilité, d'opposition.
Exercer : /parametres/confidentialite ou dpo@paroisse-nimes-sud.fr.

## 7. Cookies
| Nom | Finalité | Durée | Base légale |
|-----|----------|-------|-------------|
| sb-* (Supabase) | Session | 1 an | Nécessaire |
| theme | Thème UI | 1 an | Nécessaire |
| qr_last_scan | Anti-fraude scan QR | 10 min | Nécessaire |
| (Plausible) | Aucun cookie | — | — |

Plausible Analytics est cookieless et anonymisé (cf. ADR-052).

## 8. Sous-traitants hors UE
Cloudflare : transfert encadré par Clauses Contractuelles Types (CCT) UE.
Supabase : hébergement région UE (eu-west-3 Paris).

## 9. Mineurs
Le service est accessible à partir de 15 ans (seuil consentement RGPD France).
Pour les inscriptions au catéchisme (enfants < 15 ans), une autorisation
parentale est requise hors plateforme.

## 10. AIPD
Une analyse d'impact a été menée pour les traitements à risque modéré
(notifications push, messagerie privée). Disponible sur demande.

## 11. Modifications
Cette politique peut évoluer. Toute évolution majeure requiert une
nouvelle acceptation. ADR-058 documente la procédure.

## 12. Autorité de contrôle
Vous pouvez introduire une réclamation auprès de la CNIL : cnil.fr,
3 place de Fontenoy, 75007 Paris.
```

### Pourquoi pas de bandeau cookies si Plausible cookieless

- Plausible self-hosted ou cloud sans cookies = base légale intérêt légitime (cf. délibération CNIL 2020-091, sous réserve d'anonymisation IP).
- Avis CNIL : pas d'obligation bandeau si aucun cookie de traçage commercial + analytics anonymes.
- ADR-052 (Epic 9.4) confirme cette posture. Cette story applique.
- Décision documentée dans Politique de confidentialité section 7.

### Edge case : utilisateur OAuth sans onboarding (anciens comptes)

- Migration : pour tous les users existants au moment du deploy, on **ne force pas** la re-acceptation rétroactive (sinon UX brutale).
- À la place : email + bannière in-app "Bienvenue, merci d'accepter nos CGU mises à jour" → page `/onboarding/legal-update`.
- Documenté runbook.

### Project Structure Notes

```
globals/
  MentionsLegales.ts                           (nouveau)
  CGU.ts                                       (nouveau)
  Confidentialite.ts                           (nouveau)
  LegalRevocationFlag.ts                       (nouveau)
hooks/
  validate-legal-version.ts                    (nouveau)
  push-historique.ts                           (nouveau)
  maybe-flag-major-bump.ts                     (nouveau)
  revalidate-legal-paths.ts                    (nouveau)
collections/
  Utilisateurs.ts                              (modifié — 8 champs acceptance)
app/(frontend)/
  mentions-legales/page.tsx                    (nouveau)
  cgu/page.tsx                                 (nouveau)
  cgu/historique/page.tsx                      (nouveau)
  politique-de-confidentialite/page.tsx        (nouveau)
  politique-de-confidentialite/historique/page.tsx
  onboarding/legal-update/page.tsx             (nouveau)
  parametres/confidentialite/page.tsx          (modifié)
app/actions/
  accepter-legal.ts                            (nouveau)
  telecharger-attestation-legale.ts            (nouveau, stretch)
app/api/
  globals/legal-versions/route.ts              (nouveau — lu par middleware)
  cron/legal-broadcast/route.ts                (nouveau)
lib/
  legal/semver.ts                              (nouveau)
  legal/get-current-versions.ts                (nouveau — cache 60s)
  lexical/render.tsx                           (nouveau si absent)
middleware.ts                                  (modifié — version compare)
functions/_cron.ts                             (modifié — route legal-broadcast)
wrangler.toml                                  (modifié — cron 5min broadcast)
emails/legal-update.tsx                        (nouveau)
scripts/legal/
  seed-globals.ts                              (nouveau)
  md-to-lexical.ts                             (helper)
docs/legal/templates/
  mentions-legales-v1.md
  cgu-v1.md
  confidentialite-v1.md
docs/runbooks/legal-update.md                  (nouveau)
docs/decisions/
  ADR-031-onboarding-cgu-obligatoire.md        (modifié — note croisée)
  ADR-058-legal-semver-reacceptance.md         (nouveau)
  ADR-059-legal-proof-acceptance.md            (nouveau)
migrations/<ts>-user-legal-acceptance.ts       (nouveau)
components/footer/site-footer.tsx              (audit)
tests/...                                      (cf. AC #13)
```

### References

- LCEN, articles 6-III et 19.
- Code Civil, articles 1369-1 et suivants (preuve de l'engagement électronique).
- RGPD, articles 13, 15-22.
- CNIL délibération 2020-091 (cookies analytics anonymes).
- ADR-031, ADR-052 (à confirmer en 9.4), ADR-058, ADR-059.

### Library/Framework Requirements

- `@payloadcms/richtext-lexical` (déjà installé).
- `@react-email/components` (déjà story 8.3).
- `semver` (npm) — utilisé par notre parser maison (pas dépendance directe, on a `lib/legal/semver.ts` minimal).
- `@react-pdf/renderer` (déjà installé, stretch attestation).

### Testing Requirements

- Vitest unit + integration (≥ 90% sur `lib/legal/*`).
- Playwright E2E (3 pages + onboarding + legal-update flow).
- axe-core/playwright pour AAA (0 violation).

## Security Requirements

- **Preuve juridique opposable** : timestamp UTC + version + IP + UA stockés à chaque acceptation. Conservation 5 ans (durée prescription civile contractuelle).
- **Anti-tampering** : champ `cguAcceptedVersion` immuable côté UI (hook `beforeChange` rejette toute modification sauf via server action `accepterLegal`).
- **Append-only historique** : hook empêche la mutation/suppression d'entrées `historique[]` (sécurité juridique).
- **IP en clair** : pas d'anonymisation (la valeur de la preuve est juridique). Documenté dans Politique confidentialité section 5.
- **Access control globals** : `read: public` (textes légaux publics) — `update: super-admin || pretre` uniquement.
- **Audit log obligatoire** sur :
  - `legal.accepted` (onboarding initial).
  - `legal.reaccepted` (après major bump).
  - `legal.major-update-published` (admin a bumpé version major).
  - `legal.minor-update-published`.
  - `legal.broadcast.batch` (batch email run).
  - `legal.broadcast.completed`.
- **CSP** : pages légales pas d'embed externe (sauf si politique de confidentialité link out). Hérite de la CSP globale story 9.4.
- **Email broadcast** : signé DKIM Resend, lien CTA en HTTPS, pas de tracking pixel intrusif.
- **Vérification IP** : `cf-connecting-ip` prioritaire sur `x-forwarded-for` (Cloudflare anti-spoofing).
- **Disclaimer juridique** : la story livre des **drafts qualité production**, **non revus par avocat**. Bloquant pour mise en prod sans revue. Documenté dans le README seed.

## Performance Budget

- Pages légales : ISR `revalidate = 3600`, TTFB < 200 ms (cache CDN Cloudflare).
- LCP < 1.5 s mobile (textes statiques, aucune image dynamique).
- Endpoint `/api/globals/legal-versions` (lu par middleware) : < 50 ms p95 (cache mémoire 60 s + Edge cache).
- Middleware overhead : + 5 ms max (lecture cache + compare semver).
- Cron broadcast : 100 emails / run, max 10 s d'exécution (Cloudflare Workers cap).

## Observability Requirements

- Pino logs structurés :
  - `legal.acceptance.recorded` (userId, doc, version, ip hashed pour log mais non hashed pour DB).
  - `legal.middleware.major-bump-detected` (userId, accepted, current).
  - `legal.broadcast.batch` (count, errors).
- Métriques :
  - Taux d'acceptation onboarding : `legal.onboarding.acceptance.rate` (target > 95 %).
  - Délai moyen re-acceptation après major bump : exporté quotidien.
  - Taux ouverture email broadcast : via Resend webhook (story 8.3).
- AuditLog : voir Security Requirements.
- Alerting : si broadcast échec > 10 % d'un batch → alerte Sentry.

## Quality Gates (Definition of Done)

**Code & Build**
- [ ] `pnpm lint` 0 erreur sur fichiers story 9.7
- [ ] `pnpm typecheck` 0 erreur
- [ ] `pnpm build:cf` pass
- [ ] Migration `<ts>-user-legal-acceptance.ts` appliquée preview env

**Tests & Coverage**
- [ ] `pnpm test` 100 % vert
- [ ] Coverage ≥ 90 % sur `lib/legal/*` et `app/actions/accepter-legal.ts`
- [ ] E2E 3 pages + onboarding + legal-update vert
- [ ] Axe AAA 0 violation sur les 3 pages

**Contenu**
- [ ] 3 globals seedés en v1.0.0 (preview env vérifié)
- [ ] Disclaimer "draft qualité production — revue juridique requise" présent en tête de chaque template MD
- [ ] Footer site liens corrects vers les 3 pages
- [ ] Page `/parametres/confidentialite` affiche version acceptée
- [ ] Notice Plausible cookieless dans footer

**Sécurité**
- [ ] Hook anti-bump silencieux (impossible de modifier `contenu` sans bumper `version`)
- [ ] Hook anti-regress version
- [ ] Historique append-only
- [ ] Access control globals vérifié (read public, write admin)
- [ ] IP + UA enregistrés à chaque acceptation
- [ ] AuditLog `legal.*` créés (tests intégration)

**Middleware**
- [ ] Re-acceptation major bump testée intégration
- [ ] Pas de redirect sur minor/patch bump
- [ ] Endpoint `/api/globals/legal-versions` cache 60 s

**Email**
- [ ] Template `legal-update.tsx` rendu testé
- [ ] Cron broadcast batch ≤ 100 / run
- [ ] Idempotence broadcast (flag `broadcastCompleted`)

**Documentation**
- [ ] `docs/runbooks/legal-update.md` complet (procédure bump major, monitoring re-accept, rollback)
- [ ] `docs/legal/templates/*-v1.md` versionnés en git
- [ ] ADR-058 + ADR-059 publiés
- [ ] ADR-031 mis à jour (note croisée)

**PR**
- [ ] Capture des 3 pages publiques rendues
- [ ] Capture du flow onboarding (2 checkboxes + lien)
- [ ] Capture de `/onboarding/legal-update` après bump simulé
- [ ] Capture audit log avec events `legal.accepted` + `legal.major-update-published`
- [ ] Capture admin Payload : tentative de modif sans bump → erreur

## Dev Agent Record

### Agent Model Used
_À remplir._

### Debug Log References
_À remplir._

### Completion Notes List
_À remplir._

### File List
_À remplir._

### Review Findings
_À remplir._

## Change Log
- 2026-05-13 : Story créée pour Epic 9 (légal & RGPD).
