# Story 9.9 : Page « Veille obsèques » (numéro 24/7 `06 08 93 81 07`) + intégration footer global, page démarches, page `/demarches/obseques`, recherche, schema.org `LocalBusiness`, formulaire d'urgence sans captcha, analytics dédié et runbook d'astreinte

Status: backlog

## Story

En tant que **famille endeuillée qui vient de perdre un proche et qui cherche, parfois en pleine nuit, un contact humain rapide auprès d'un prêtre catholique de l'ensemble Nîmes Sud-Ouest pour organiser des obsèques chrétiennes**,
je veux **trouver en moins de 10 secondes, depuis n'importe quelle page de la plateforme, le numéro de veille `06 08 93 81 07` joignable 24/7, une page dédiée sobre, empathique, qui explique ce qui va se passer quand j'appelle, ce qui se prépare ensuite (liturgie, démarches civiles, soutien post-deuil), et un formulaire de contact d'urgence alternatif si l'appel ne passe pas**,
afin de **ne pas rester seul·e face au deuil, comprendre la démarche pastorale sans jargon, être accompagné·e humainement par l'Église à toute heure, et amorcer sereinement la préparation de la cérémonie sans me sentir jugé·e ou pressé·e**.

## Contexte et dépendances

- **Pré-requis** :
  - Story 1.1 (bootstrap infra, layout racine).
  - Story 1.13 (env vars, secrets Resend).
  - Story 1.12 (Resend transactionnel).
  - Story 6.3 (rate-limit KV Cloudflare — réutilisé pour le formulaire urgence).
  - Story 7.6 (page `/demarches` et démarche `obseques` déjà publiées — cf. `lib/demarches/catalog.ts`).
  - Story 9.3 (audit a11y AAA — réutilise les helpers axe).
- **Couplages** :
  - **`lib/demarches/catalog.ts`** : la démarche `obseques` référence déjà `url: '/veille-obseques'` (champ `liensComplementaires`) et `quiContacter: 'urgence-obseques'`. **Cette story matérialise la page cible** (qui retourne actuellement 404).
  - **`components/footer/site-footer.tsx`** : ajouter bloc « Urgence obsèques » persistant.
  - **`app/(frontend)/demarches/page.tsx`** : ajouter bandeau de tête lien rapide.
  - **`app/(frontend)/demarches/obseques/page.tsx`** : encart en tête.
  - **Story 8.8/8.9 (recherche)** : la page est indexée et remonte sur « obsèques », « deuil », « décès », « pompes funèbres », « enterrement », « prêtre garde ».
  - **Global Payload `ContactsUrgence`** : numéro stocké côté CMS pour édition sans deploy.
- **Source de vérité** :
  - **Numéro de garde** : `+33 6 08 93 81 07` (E.164 `+33608938107`, affichage FR `06 08 93 81 07`).
  - Global Payload `globals/ContactsUrgence` (champ `veilleObseques: string`, validé regex FR).
  - Texte éditorial figé dans `lib/veille-obseques/content.ts` (constante TS) — version v1.0, mise à jour via PR + relecture prêtre obligatoire.
- **Hors-périmètre** :
  - Envoi SMS automatisé Twilio/OVH au prêtre de garde (différé story 9.10 — pour cette story, email Resend uniquement, SMS documenté en option dans le runbook).
  - Astreinte automatisée multi-prêtres (planning de garde rotatif — différé Epic 10).
  - Intégration avec pompes funèbres tierces (hors scope).
  - Module deuil interactif (parcours, accompagnement long terme — story future).
  - Statistiques publiques (combien d'obsèques/an) — sensibilité éditoriale, pas de mise en avant.

## Acceptance Criteria

1. **AC-1 — Route `/veille-obseques` (page server component)** :
   - Fichier : `app/(frontend)/veille-obseques/page.tsx`.
   - Slug en français sans accent (route-safe, cohérent avec la convention `kebab-case` FR du projet).
   - Server Component pur (zéro `'use client'` sauf composant `<StickyCallButton>` mobile).
   - `export const dynamic = 'force-static'` ou `revalidate = 86400` (page éditoriale stable).
   - Cache CDN Cloudflare : header `Cache-Control: public, s-maxage=86400, stale-while-revalidate=604800`.
   - Réponse HTTP 200 OK, content-type `text/html; charset=utf-8`.
   - Robots `index, follow`, priorité sitemap `0.9` (page haute importance).

2. **AC-2 — Contenu éditorial (figé v1.0)** :
   - **H1** : « Vous traversez un deuil — nous sommes là. »
   - **Bandeau 24/7** (en haut, plein écran-width, fond `--color-spiritual-soft`, contraste AAA) :
     - Mention : « Un prêtre vous répond, à toute heure. »
     - Numéro : `06 08 93 81 07` (typographie large `text-3xl md:text-4xl`, monospace ou tabular-nums).
     - CTA principal : `<a href="tel:+33608938107">Appeler maintenant</a>` (bouton ≥ 56 px, focus ring AAA).
   - **Section « Vous n'êtes pas seul·e »** (3 paragraphes, voir Dev Notes pour le texte intégral) : la démarche d'accueil de l'Église, l'écoute, le respect des croyances et non-croyances, le secret pastoral.
   - **Section « Que se passe-t-il quand vous appelez ? »** : liste ordonnée des 5 étapes (rappel rapide, écoute, RDV physique, organisation cérémonie, accompagnement post).
   - **Section « Si l'appel ne passe pas »** : numéros secondaires (standards paroisses en heures ouvrables), formulaire de contact d'urgence (cf. AC-5), email `contact@nimes-sud.catholique.fr`.
   - **Section « Préparation des obsèques »** : 2-3 lignes + CTA secondaire vers `/demarches/obseques` (déjà existante).
   - **Section « Soutien spirituel post-deuil »** : présentation des groupes de soutien (requête Payload côté serveur sur collection `Groupes` filtrée `categorie='soutien-deuil'`), avec gracieux fallback si zéro résultat (« Contacte ta paroisse pour être orienté·e »).
   - **Section « Une prière pour les défunts »** : citation de la prière liturgique du domaine public — utiliser **le texte officiel du Missel romain pour les défunts** (« Donne-leur, Seigneur, le repos éternel… ») avec attribution sobre « Liturgie catholique, prière pour les défunts ». **Ne pas générer de texte spirituel ad-hoc.**
   - **Aucune image principale** (décision documentée ADR-061). Une seule icône décorative `aria-hidden` discrète en haut (croix sobre, SVG inline ≤ 1 ko).
   - Texte éditorial figé dans `lib/veille-obseques/content.ts` (constantes TS, versionnées v1.0).

3. **AC-3 — Numéro stocké côté CMS (global Payload)** :
   - Nouveau global Payload : `globals/ContactsUrgence.ts`.
   - Schéma : `{ veilleObseques: string (required, regex FR `/^(?:\+33|0)[1-9](?:[ .-]?\d{2}){4}$/`), email: string (required, format email), notes: textarea (optionnel — instructions internes pour ops) }`.
   - Seed initial : `veilleObseques = '+33608938107'`, `email = 'contact@nimes-sud.catholique.fr'`.
   - Accès : lecture publique, écriture `super-admin` ou `pretre`.
   - Helper `lib/veille-obseques/get-contact.ts` : `getVeilleObsequesContact()` retourne `{ phoneE164, phoneDisplay, email }` avec normalisation E.164 / format affichage FR.
   - La page lit le global au build (revalidate 1h) — éviter les requêtes Payload runtime sur chaque hit CDN.

4. **AC-4 — Lien `tel:` accessible et tracé** :
   - `<a href="tel:+33608938107" aria-label="Appeler la ligne d'urgence obsèques au zéro six, zéro huit, quatre-vingt-treize, quatre-vingt-un, zéro sept, disponible vingt-quatre heures sur vingt-quatre">`.
   - Le numéro visible utilise `<span>` séparés par des espaces fines insécables (` `) pour favoriser le découpage VoiceOver.
   - Plausible custom event `obseques-tel-click` tagué sur le lien (`data-plausible-event-name="obseques-tel-click"`) — pas de PII, juste compteur agrégé.
   - Plausible custom event `obseques-page-view` (en plus du pageview natif).
   - Bouton sticky-bottom mobile (composant `<StickyCallButton>` client) :
     - Visible **uniquement** sur cette page, **uniquement** ≤ 768 px.
     - Hauteur ≥ 56 px, focus ring AAA, contraste 7:1.
     - `aria-label` identique au lien principal.
     - Bloc `prefers-reduced-motion` respecté (pas d'animation slide-in).

5. **AC-5 — Formulaire de contact d'urgence (alternative au tel:)** :
   - Route handler : `app/api/obseques-urgence/route.ts` (POST).
   - Champs (form HTML natif, action POST `/api/obseques-urgence`, method POST, enctype `application/x-www-form-urlencoded`) :
     - `nom` (text, required, 2-80 chars).
     - `telephone` (tel, required, regex FR identique global).
     - `message` (textarea, optional, max 500 chars).
     - `honeypot` (input hidden `name="_website"`, doit rester vide — anti-spam).
   - Validation Zod côté serveur (`lib/veille-obseques/schema.ts`).
   - **Pas de captcha** (frein en situation d'urgence — décision documentée ADR-061).
   - Anti-spam : honeypot + rate-limit KV `obseques-urgent:<ip>` à 3 requêtes / heure (cf. `lib/rate-limit/kv.ts`). Dégrade gracieusement en dev.
   - Envoi Resend : From `Veille obsèques <ne-pas-repondre@nimes-sud.catholique.fr>`, To `<email du global ContactsUrgence>`, Subject `[URGENT — Obsèques] Contact de <nom>`, plaintext + HTML, signature « Envoyé depuis la veille obsèques nimes-sud.catholique.fr ».
   - Réponse :
     - Success : redirect 303 vers `/veille-obseques?submitted=1#confirmation`.
     - Validation error : redirect 303 vers `/veille-obseques?error=<code>#formulaire`.
     - Rate-limit hit : redirect 303 vers `/veille-obseques?error=rate_limit#formulaire` + numéro tel: encore plus mis en avant (« Si urgent, appelle directement »).
   - Pas de JS client requis (form HTML natif). Si JS dispo, progressive enhancement minimal (état de soumission visuel).
   - AuditLog event `obseques.urgent-contact-submitted` (champ `ip` hashé SHA-256, **pas en clair**) — cf. Story 6.7 (AuditLog).
   - Email Resend logué (event id, retry si fail < 3 tentatives via Resend webhook story 1.12).

6. **AC-6 — Intégration footer (toutes pages)** :
   - `components/footer/site-footer.tsx` modifié : ajouter bloc « Urgence obsèques » **séparé** des liens habituels, en haut du footer (`order` visuel avant les liens légaux).
   - Layout : icône téléphone (heroicons `phone` 24 px), libellé « Veille obsèques 24/7 », numéro cliquable, lien « En savoir plus → `/veille-obseques` ».
   - Style sobre, pas tape-à-l'œil mais **identifiable au premier coup d'œil** : fond `--color-spiritual-soft` (contraste AAA), border-top, padding généreux.
   - Présent sur les 5 + pages testées (home, /demarches, /communaute, /prier, /parametres, /admin frontend) — smoke test E2E.
   - `aria-label` du bloc : `aria-label="Numéro de veille obsèques accessible 24 heures sur 24"`.

7. **AC-7 — Intégration page `/demarches`** :
   - Bandeau persistant en haut de `app/(frontend)/demarches/page.tsx` (au-dessus de la grille de cartes) :
     - Texte : « En cas d'urgence obsèques, appelle directement le **06 08 93 81 07** (24/7). »
     - CTA secondaire : `→ Page veille obsèques`.
     - Style : `Alert` shadcn variant `info` (pas `destructive` — éviter le rouge anxiogène), icône `phone`.
   - Bandeau identique en tête de `app/(frontend)/demarches/obseques/page.tsx` (si déjà créée — sinon, story 7.6 le prend en compte).
   - Carte « Obsèques » du catalogue : badge visuel `urgence: 'urgent'` (déjà présent dans schema) → s'assurer que le composant carte mette en avant cet état (orange empathique, pas rouge alarme).
   - **Pas d'intégration sur la home** (sensibilité éditoriale — décision ADR-061).

8. **AC-8 — Recherche (couplage story 8.8/8.9)** :
   - Document indexé Meilisearch index `pages-statiques` (ou ajouter à un index dédié `pages` si pas encore créé en 8.8) :
     - `id: 'veille-obseques'`, `indexName: 'pages'`, `title: 'Veille obsèques 24/7'`, `body: <texte page>`, `url: '/veille-obseques'`, `tags: ['obseques', 'deuil', 'deces', 'enterrement', 'pompes-funebres', 'pretre', 'garde', 'urgence']`, `publishedAt: <buildTime>`, ranking boost `+10` (champ `extra.boost`).
   - Synonyms ajoutés à l'index : `'deces': ['décès', 'mort', 'defunt', 'défunt']`, `'obseques': ['obsèques', 'enterrement', 'funerailles', 'funérailles']`.
   - Requête `obsèques`, `deuil`, `décès`, `enterrement`, `pompes funèbres` → `/veille-obseques` en **première position** dans les résultats.
   - Tests smoke search inclus dans `scripts/search/smoke-test.ts` (étendre — vérifier que la veille remonte sur ces 5 requêtes).

9. **AC-9 — SEO et schema.org** :
   - `<title>Veille obsèques — Paroisse Nîmes Sud-Ouest — Numéro 24/7</title>` (≤ 70 chars).
   - `<meta name="description" content="Vous avez perdu un proche ? Un prêtre vous répond 24h/24 au 06 08 93 81 07. Accompagnement chrétien sobre, respectueux, sans jugement.">` (155 chars).
   - Open Graph : `og:title`, `og:description`, `og:type=website`, `og:url=https://nimes-sud.catholique.fr/veille-obseques`. **Pas d'image OG** (cohérence sobriété éditoriale).
   - Schema.org JSON-LD injecté en `<head>` (server-rendered) :
     ```json
     {
       "@context": "https://schema.org",
       "@type": "LocalBusiness",
       "name": "Veille obsèques — Paroisses Nîmes Sud-Ouest",
       "telephone": "+33608938107",
       "openingHours": "Mo-Su 00:00-23:59",
       "url": "https://nimes-sud.catholique.fr/veille-obseques",
       "areaServed": "Nîmes Sud-Ouest",
       "description": "Ligne d'écoute et accompagnement obsèques 24/7 par les prêtres des paroisses Nîmes Sud-Ouest."
     }
     ```
   - Sitemap : entrée `/veille-obseques` avec `priority=0.9`, `changefreq=monthly`.
   - Robots : `index, follow`.

10. **AC-10 — Accessibilité (WCAG AAA)** :
    - H1 unique, h2 sur chaque section, ordre logique.
    - Landmarks : `<main>`, `<section aria-labelledby>`.
    - Focus visible sur tous les éléments interactifs (focus ring 2 px contraste AAA).
    - Contraste minimum 7:1 sur tous les textes (cf. story 9.3 helpers).
    - `tel:` link `aria-label` explicite (cf. AC-4).
    - Bouton sticky mobile ≥ 56 × 56 px (touch target AAA).
    - Formulaire : `<label for>` explicite, `aria-describedby` pour les erreurs, `aria-required="true"`, `inputmode="tel"` sur champ téléphone.
    - Reduced motion : `@media (prefers-reduced-motion: reduce)` désactive toute animation.
    - Test axe AAA : `tests/e2e/veille-obseques-a11y.spec.ts` → 0 violation.

11. **AC-11 — Performance** :
    - 0 JS client sur la page (sauf composant `<StickyCallButton>` chargé en lazy `<Suspense>` sans bloquant LCP).
    - LCP < 1.5 s sur Lighthouse mobile (Slow 4G).
    - CLS = 0.
    - TBT < 50 ms.
    - Lighthouse Perf score ≥ 95 (mobile).
    - Bundle JS additionnel ≤ 2 ko (StickyCallButton).
    - Page HTML pre-rendered au build, servie depuis Cloudflare CDN.

12. **AC-12 — Tests** :
    - **E2E** :
      - `tests/e2e/veille-obseques.spec.ts` :
        - GET `/veille-obseques` → 200, h1 visible, numéro affiché `06 08 93 81 07`, `tel:` link `href="tel:+33608938107"`, lien vers `/demarches/obseques` présent.
        - Sticky button visible viewport ≤ 768 px, masqué desktop.
        - Footer bloc « Urgence obsèques » visible depuis `/`, `/demarches`, `/communaute`, `/prier`, `/parametres`.
      - `tests/e2e/veille-obseques-a11y.spec.ts` : axe AAA 0 violation.
      - `tests/e2e/veille-obseques-form.spec.ts` : POST formulaire valide → redirect success + state visible. POST honeypot rempli → silent 200 sans envoi mail.
    - **Integration** :
      - `tests/integration/obseques-urgent-form.test.ts` : POST avec data valide → email Resend envoyé (mock), AuditLog créé. Rate-limit après 3 requêtes/heure (mock KV).
      - `tests/integration/obseques-urgent-form-honeypot.test.ts` : honeypot non vide → 200 silent, pas d'email.
    - **Unit** :
      - `tests/unit/components/sticky-call-button.test.tsx` : visible/masqué selon viewport mock, aria-label correct.
      - `tests/unit/lib/veille-obseques/get-contact.test.ts` : normalisation E.164 + format display.
      - `tests/unit/lib/veille-obseques/schema.test.ts` : validation Zod (téléphone valide/invalide, message ≤ 500).
    - Coverage `lib/veille-obseques/*` ≥ 90 %, `components/sticky-call-button.tsx` ≥ 85 %.

13. **AC-13 — Documentation** :
    - `docs/content-editorial/veille-obseques.md` :
      - Tonalité éditoriale obligatoire (sobre, empathique, sans jargon, sans pathos, accueil universel).
      - Mots interdits : « deuil heureux », « passage », « ils nous regardent de là-haut » (formules clivantes), promesses simplistes.
      - Mots privilégiés : « accompagner », « écouter », « présence », « simplement », « à ton rythme ».
      - Procédure de mise à jour : PR + relecture obligatoire d'au moins **un prêtre** + tag `editorial-veille-obseques`.
    - `docs/runbooks/obseques-urgent-form.md` :
      - Qui reçoit l'email (boîte `contact@nimes-sud.catholique.fr`, prêtre de garde + secrétariat).
      - SLA de réaction (rappel < 1h en journée, < 3h la nuit).
      - Procédure d'escalade si pas de réponse (cascade vers numéro standard diocèse).
      - Monitoring : alerte Resend webhook si `delivered=false` 3× consécutifs.
      - Option SMS future (Twilio/OVH) documentée mais hors scope.
    - `docs/decisions/ADR-061-veille-obseques-page-dediee.md` : page dédiée vs modal contextuel vs widget chat — justification page dédiée (SEO, partageable, accessible, indexable).

## Tasks / Subtasks

- [ ] **Task 1 — Global Payload `ContactsUrgence` + seed** (AC #3)
  - [ ] 1.1 Créer `globals/ContactsUrgence.ts` (slug `contacts-urgence`).
  - [ ] 1.2 Champs Zod-validés (téléphone regex FR, email format).
  - [ ] 1.3 Migration Payload (`pnpm payload:migrate:create veille-obseques-global`).
  - [ ] 1.4 Seed initial (script `scripts/seed/seed-contacts-urgence.ts` ou seed Payload natif).
  - [ ] 1.5 Helper `lib/veille-obseques/get-contact.ts` + tests unit.

- [ ] **Task 2 — Page `/veille-obseques`** (AC #1, #2, #4, #9, #10, #11)
  - [ ] 2.1 Route `app/(frontend)/veille-obseques/page.tsx` (Server Component).
  - [ ] 2.2 Contenu éditorial figé dans `lib/veille-obseques/content.ts`.
  - [ ] 2.3 Composant `<UrgencyBanner>` (top bandeau 24/7).
  - [ ] 2.4 Composant `<StickyCallButton>` client (mobile only, lazy).
  - [ ] 2.5 Composant `<UrgentContactForm>` (form HTML natif, server action ou route handler).
  - [ ] 2.6 Section soutien deuil (requête Payload `Groupes` filtre `categorie='soutien-deuil'`).
  - [ ] 2.7 Schema.org JSON-LD `LocalBusiness`.
  - [ ] 2.8 Metadata Next.js `generateMetadata`.
  - [ ] 2.9 Cache headers + `revalidate = 86400`.

- [ ] **Task 3 — Formulaire urgence POST** (AC #5)
  - [ ] 3.1 Route handler `app/api/obseques-urgence/route.ts`.
  - [ ] 3.2 Schema Zod `lib/veille-obseques/schema.ts`.
  - [ ] 3.3 Validation honeypot + rate-limit KV (`lib/rate-limit/kv.ts`).
  - [ ] 3.4 Envoi Resend (template HTML + plain).
  - [ ] 3.5 AuditLog `obseques.urgent-contact-submitted` (IP hashé SHA-256).
  - [ ] 3.6 Redirect 303 success/error.

- [ ] **Task 4 — Intégration footer global** (AC #6)
  - [ ] 4.1 Modifier `components/footer/site-footer.tsx` — bloc « Urgence obsèques » séparé en haut.
  - [ ] 4.2 Icône phone heroicons (inline SVG).
  - [ ] 4.3 Lien tel: + lien `/veille-obseques`.
  - [ ] 4.4 Smoke E2E 5+ pages.

- [ ] **Task 5 — Intégration page démarches** (AC #7)
  - [ ] 5.1 Bandeau Alert info en tête de `app/(frontend)/demarches/page.tsx`.
  - [ ] 5.2 Encart identique en tête de `app/(frontend)/demarches/obseques/page.tsx`.
  - [ ] 5.3 Vérifier badge `urgence: 'urgent'` sur carte obsèques (palette orange empathique).

- [ ] **Task 6 — Recherche** (AC #8)
  - [ ] 6.1 Indexer document `veille-obseques` (cf. story 8.8 — étendre `lib/search/index-static-pages.ts` si pas créé).
  - [ ] 6.2 Ajouter synonyms Meilisearch.
  - [ ] 6.3 Étendre `scripts/search/smoke-test.ts` (5 requêtes deuil).

- [ ] **Task 7 — SEO** (AC #9)
  - [ ] 7.1 Sitemap : ajouter entrée `/veille-obseques`.
  - [ ] 7.2 Robots `index, follow`.
  - [ ] 7.3 OG tags (pas d'image).

- [ ] **Task 8 — Analytics** (AC #4)
  - [ ] 8.1 Tagger `tel:` link `data-plausible-event-name="obseques-tel-click"`.
  - [ ] 8.2 Pageview custom `obseques-page-view`.
  - [ ] 8.3 Documenter dans `docs/analytics/events.md` (ou créer).

- [ ] **Task 9 — Tests** (AC #12)
  - [ ] 9.1 E2E `veille-obseques.spec.ts`.
  - [ ] 9.2 E2E a11y `veille-obseques-a11y.spec.ts`.
  - [ ] 9.3 E2E form `veille-obseques-form.spec.ts`.
  - [ ] 9.4 Integration `obseques-urgent-form.test.ts` (+ honeypot).
  - [ ] 9.5 Unit `sticky-call-button.test.tsx`, `get-contact.test.ts`, `schema.test.ts`.

- [ ] **Task 10 — Documentation** (AC #13)
  - [ ] 10.1 `docs/content-editorial/veille-obseques.md` (guide éditorial).
  - [ ] 10.2 `docs/runbooks/obseques-urgent-form.md` (qui reçoit, SLA, escalade).
  - [ ] 10.3 ADR-061 (page dédiée vs modal).

- [ ] **Task 11 — Review pastorale** (AC #2)
  - [ ] 11.1 Faire relire le texte éditorial par au moins un prêtre de l'ensemble Nîmes Sud-Ouest.
  - [ ] 11.2 Documenter approbation (capture / signature dans le PR).

## Dev Notes

### Tonalité éditoriale (CRITIQUE)

Cette page est lue par des familles **en état de choc**. La tonalité doit être :

- **Sobre** : pas de pathos, pas d'hyperboles, pas d'émojis, pas de couleurs vives.
- **Empathique sans complaisance** : reconnaître la douleur sans s'y attarder, orienter vers l'action.
- **Universelle** : accueillir croyants, non-croyants, autres confessions, sans condition.
- **Humble** : ne rien promettre que l'on ne peut tenir (« nous écoutons » plutôt que « nous guérissons »).
- **Pratique** : la famille a besoin de savoir **quoi faire maintenant**.

### Texte éditorial v1.0 (figé, à seeder)

**H1** : Vous traversez un deuil — nous sommes là.

**Bandeau 24/7** : Un prêtre vous répond, à toute heure.
**06 08 93 81 07**

**Section « Vous n'êtes pas seul·e »** :

> Vous venez de perdre un proche. Quelle que soit l'heure, quelle que soit votre situation, vous pouvez nous appeler. Un prêtre des paroisses de l'ensemble Nîmes Sud-Ouest répond à ce numéro, jour et nuit.
>
> Vous n'avez pas besoin d'être pratiquant, ni même croyant, pour nous appeler. L'Église accompagne les familles en deuil, sans condition, sans jugement, simplement.
>
> Nous prenons le temps de vous écouter. Ensuite, ensemble, nous voyons comment organiser une cérémonie qui respecte celui ou celle que vous avez perdu — et qui vous respecte, vous, dans ce que vous vivez.

**Section « Que se passe-t-il quand vous appelez ? »** :

1. Un prêtre décroche, ou vous rappelle dans l'heure.
2. Il vous écoute. Vous lui dites ce qui s'est passé, à votre rythme.
3. Il vous propose un rendez-vous, chez vous, dans la paroisse, ou par téléphone.
4. Ensemble, vous préparez la cérémonie : lieu, lectures, musique, hommages.
5. Après les obsèques, vous restez en lien si vous le souhaitez — accompagnement de deuil, messe de souvenir, écoute.

**Section « Si l'appel ne passe pas »** :

> Si la ligne ne répond pas, ou si vous préférez écrire, vous pouvez nous laisser un message ci-dessous. Nous vous rappelons rapidement.
> En journée, vous pouvez aussi joindre directement le secrétariat de votre paroisse.

**Section « Préparation des obsèques »** :

> Une fois le premier contact établi, plusieurs étapes vous attendent : démarches civiles, choix du lieu, préparation liturgique. Une page dédiée détaille chaque étape, à ton rythme.
> → **Préparer les obsèques d'un proche** (lien `/demarches/obseques`)

**Section « Soutien spirituel post-deuil »** :

> Le deuil ne s'arrête pas le jour de la cérémonie. Plusieurs groupes d'accompagnement existent dans nos paroisses, pour celles et ceux qui le souhaitent.
> (Liste dynamique depuis Payload `Groupes` filtrée `categorie='soutien-deuil'`)

**Section « Une prière pour les défunts »** :

> Donne-leur, Seigneur, le repos éternel,
> et que brille à leurs yeux la lumière sans déclin.
> Qu'ils reposent en paix.
> Amen.
>
> — *Prière liturgique pour les défunts (Missel romain)*

### Schéma global Payload `ContactsUrgence`

```ts
// globals/ContactsUrgence.ts
import type { GlobalConfig } from 'payload'

export const ContactsUrgence: GlobalConfig = {
  slug: 'contacts-urgence',
  label: 'Contacts d\'urgence',
  access: {
    read: () => true,
    update: ({ req: { user } }) =>
      Boolean(user && ['super-admin', 'pretre'].includes(user.role)),
  },
  fields: [
    {
      name: 'veilleObseques',
      label: 'Numéro veille obsèques (24/7)',
      type: 'text',
      required: true,
      validate: (val) => {
        if (typeof val !== 'string') return 'Téléphone requis'
        return /^(?:\+33|0)[1-9](?:[ .\-]?\d{2}){4}$/.test(val) ||
          'Format invalide (ex: 06 08 93 81 07)'
      },
      defaultValue: '+33608938107',
    },
    {
      name: 'email',
      label: 'Email de contact urgence',
      type: 'email',
      required: true,
      defaultValue: 'contact@nimes-sud.catholique.fr',
    },
    {
      name: 'notes',
      label: 'Notes internes (ops)',
      type: 'textarea',
    },
  ],
}
```

### Snippet `tel:` + sticky button

```tsx
// composant simplifié
<a
  href={`tel:${phoneE164}`}
  aria-label={`Appeler la ligne d'urgence obsèques au ${phoneDisplaySpelled}, disponible 24 heures sur 24`}
  data-plausible-event-name="obseques-tel-click"
  className="min-h-[56px] inline-flex items-center gap-3 rounded-2xl bg-[var(--color-spiritual)] px-6 py-4 text-lg font-semibold text-white focus-visible:ring-4 focus-visible:ring-[var(--color-spiritual-focus)]"
>
  <PhoneIcon aria-hidden="true" className="size-6" />
  Appeler maintenant
</a>
```

```tsx
// StickyCallButton mobile
'use client'
export function StickyCallButton({ phoneE164, phoneDisplaySpelled }: Props) {
  return (
    <div
      className="fixed inset-x-0 bottom-0 z-50 border-t bg-white p-3 shadow-lg md:hidden motion-reduce:transition-none"
      role="region"
      aria-label="Appel rapide veille obsèques"
    >
      <a
        href={`tel:${phoneE164}`}
        aria-label={`Appeler ${phoneDisplaySpelled}, 24h/24`}
        data-plausible-event-name="obseques-tel-click"
        className="flex min-h-[56px] w-full items-center justify-center rounded-xl bg-[var(--color-spiritual)] font-semibold text-white"
      >
        Appeler 06 08 93 81 07
      </a>
    </div>
  )
}
```

### Pièges à éviter

- **Pas d'image principale** — éviter le piège visuel anxiogène (bougie, croix sombre Shutterstock).
- **Pas de rouge** — préférer la palette « spirituelle » sobre du design system (bleu nuit, ocre).
- **Pas de captcha** — frein critique en situation d'urgence (cf. ADR-061).
- **Pas de modal home** — la home n'est pas le bon endroit (respect émotionnel des autres utilisateurs).
- **Pas de générateur de prière IA** — utiliser uniquement texte liturgique reconnu.
- **Pas de chiffres macabres** — pas de stats « X obsèques/mois ».

### Project Structure Notes

```
app/(frontend)/veille-obseques/
  page.tsx                                             (nouveau, Server Component)
  _components/
    urgency-banner.tsx                                 (server)
    sticky-call-button.tsx                             (client, mobile)
    urgent-contact-form.tsx                            (server form)
    post-deuil-groupes-list.tsx                        (server, fetch Payload)
app/api/obseques-urgence/
  route.ts                                             (nouveau, POST handler)
globals/ContactsUrgence.ts                             (nouveau)
payload.config.ts                                      (modifié — ajout global)
lib/veille-obseques/
  content.ts                                           (texte éditorial figé v1.0)
  get-contact.ts                                       (helper E.164 + display)
  schema.ts                                            (Zod form schema)
  send-urgent-email.ts                                 (Resend helper)
components/footer/site-footer.tsx                      (modifié — bloc urgence)
app/(frontend)/demarches/page.tsx                      (modifié — bandeau tête)
app/(frontend)/demarches/obseques/page.tsx             (modifié — encart tête)
docs/content-editorial/veille-obseques.md
docs/runbooks/obseques-urgent-form.md
docs/decisions/ADR-061-veille-obseques-page-dediee.md
tests/e2e/veille-obseques.spec.ts
tests/e2e/veille-obseques-a11y.spec.ts
tests/e2e/veille-obseques-form.spec.ts
tests/integration/obseques-urgent-form.test.ts
tests/integration/obseques-urgent-form-honeypot.test.ts
tests/unit/components/sticky-call-button.test.tsx
tests/unit/lib/veille-obseques/get-contact.test.ts
tests/unit/lib/veille-obseques/schema.test.ts
migrations/<ts>-contacts-urgence-global.ts             (nouveau)
```

### References

- `lib/demarches/catalog.ts` — démarche `obseques` (slug, url, quiContacter).
- `lib/rate-limit/kv.ts` — rate-limit Cloudflare KV (story 6.3).
- Story 1.12 — Resend setup.
- Story 6.7 — AuditLog.
- Story 8.8/8.9 — indexation Meilisearch.
- CLAUDE.md — env vars Zod, no in-memory rate limit.
- Missel romain — prière pour les défunts (domaine public liturgique).

### Library/Framework Requirements

- Aucune nouvelle dépendance.
- Réutilise `resend`, `payload`, `zod`, shadcn `<Alert>`, heroicons (déjà au projet).

### Testing Requirements

- Vitest unit + integration.
- Playwright E2E avec axe-core (config story 9.3).
- Coverage `lib/veille-obseques/*` ≥ 90 %.

## Security Requirements

- **Rate-limit KV** : 3 requêtes / heure / IP sur `/api/obseques-urgence` (assez strict pour éviter spam, assez souple pour ne pas bloquer une famille qui retente).
- **Honeypot** anti-bot : champ `_website` invisible — si rempli, retour 200 silent sans envoi mail (pas de signal au bot).
- **Pas de captcha** : décision pastorale assumée, documentée ADR-061. Combinaison honeypot + rate-limit + log Resend webhooks suffit.
- **Validation Zod stricte** : téléphone regex FR, nom 2-80 chars, message ≤ 500 chars, rejet HTML / scripts.
- **PII** : IP hashée SHA-256 dans AuditLog (pas en clair). Nom + tel transmis par email mais **pas stockés en DB** (one-shot).
- **Secret pastoral** : la boîte mail destination est restreinte au prêtre de garde + secrétariat — RGPD article 9 (données spirituelles).
- **CSP** : pas de inline script (sauf JSON-LD `<script type="application/ld+json">` autorisé via nonce).
- **Headers** : `X-Robots-Tag: index, follow`, `Referrer-Policy: strict-origin-when-cross-origin`.

## Performance Budget

- **LCP** < 1.5 s mobile Slow 4G (target Lighthouse).
- **CLS** = 0 (pas d'image, pas de pub).
- **TBT** < 50 ms.
- **JS bundle** additionnel ≤ 2 ko (`StickyCallButton` lazy).
- **HTML** servi pre-rendered Cloudflare CDN.
- **Resend latence** non bloquante UI (formulaire POST → redirect immédiat, mail envoyé fire-and-forget avec retry async).

## Observability Requirements

- **Plausible events** :
  - `obseques-tel-click` (clic sur n'importe quel `tel:` lien de la page + footer + sticky).
  - `obseques-page-view` (pageview custom).
  - `obseques-form-submit` (submit form succès).
  - `obseques-form-rate-limit` (rate-limit hit).
- **Pino logs** :
  - `veille-obseques.email.sent` (info, event id Resend).
  - `veille-obseques.email.failed` (error, retry count).
  - `veille-obseques.honeypot.triggered` (warn, IP hashée).
  - `veille-obseques.rate-limit.hit` (warn, IP hashée).
- **AuditLog** : `obseques.urgent-contact-submitted` (cf. story 6.7).
- **Resend webhook** : monitoring `email.delivered`, `email.bounced`, alerte si 3 bounces consécutifs sur la boîte destination.
- **Cron health** : pas de cron dédié (page statique), mais smoke test E2E nightly inclus dans CI.

## Quality Gates (Definition of Done)

**Code & Build**
- [ ] `pnpm lint` 0 erreur
- [ ] `pnpm typecheck` 0 erreur
- [ ] `pnpm build:cf` pass
- [ ] Migration `contacts-urgence-global` appliquée + commit

**Tests & Coverage**
- [ ] `pnpm test` 100 % vert (unit + integration)
- [ ] `pnpm test:e2e veille-obseques*` 100 % vert
- [ ] Coverage `lib/veille-obseques/*` ≥ 90 %
- [ ] Axe AAA 0 violation

**Performance**
- [ ] Lighthouse Perf ≥ 95 mobile
- [ ] LCP < 1.5 s
- [ ] CLS = 0
- [ ] Bundle JS additionnel ≤ 2 ko

**Sécurité**
- [ ] Rate-limit KV testé (3/h)
- [ ] Honeypot testé (silent 200)
- [ ] PII : IP hashée AuditLog vérifiée
- [ ] Validation Zod testée (téléphone FR)

**Contenu**
- [ ] Texte v1.0 figé dans `lib/veille-obseques/content.ts`
- [ ] **Relecture pastorale validée** (au moins un prêtre, capture/signature dans le PR)
- [ ] Pas de pathos, pas de jargon (lecture éditoriale documentée)

**Intégrations**
- [ ] Footer présent sur 5+ pages (smoke E2E)
- [ ] Bandeau `/demarches` visible
- [ ] Encart `/demarches/obseques` visible
- [ ] Recherche : `/veille-obseques` ranked #1 sur « obsèques », « deuil », « décès », « enterrement », « pompes funèbres » (smoke test search)

**SEO**
- [ ] `<title>` + meta description valides
- [ ] Schema.org JSON-LD `LocalBusiness` validé via Rich Results Test Google
- [ ] Sitemap entry priority 0.9
- [ ] OG tags présents

**Documentation**
- [ ] `docs/content-editorial/veille-obseques.md` (guide éditorial complet)
- [ ] `docs/runbooks/obseques-urgent-form.md` (SLA, escalade, monitoring)
- [ ] ADR-061 (page dédiée vs modal)

**PR**
- [ ] Capture **desktop** : layout complet de la page (banner + sections + footer)
- [ ] Capture **mobile** : sticky-call-button visible bas écran
- [ ] Capture footer urgence visible sur 3 pages différentes
- [ ] Capture mail-tester.com du formulaire urgence : score ≥ 8/10
- [ ] Capture Resend dashboard email reçu (anonymisé)
- [ ] Capture Lighthouse mobile (Perf ≥ 95, A11y ≥ 95, SEO ≥ 95)
- [ ] Capture axe-core report 0 violation
- [ ] Capture Rich Results Test Google (Schema.org `LocalBusiness` valide)
- [ ] **Capture / signature relecture pastorale** (mail, validation, ou commentaire PR d'un prêtre)
- [ ] Capture smoke search : `/veille-obseques` #1 sur les 5 requêtes deuil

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
- 2026-05-13 : Story créée pour Epic 9 (story 9.9). Status `backlog`.
