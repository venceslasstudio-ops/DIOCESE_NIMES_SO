# UX / UI Feature Specification — Paroisse Nîmes Sud-Ouest

> Document destiné à un agent design (« claude design ») afin de produire le design complet de l'interface.
> Source unique : `_bmad-output/planning-artifacts/epics.md` + 110 stories d'implémentation + `docs/architecture/*`.
> Stack figée : Next.js 15 (App Router) + Payload CMS v3 + Supabase + Tailwind 4 + shadcn/ui + Cloudflare Pages + PWA.
>
> **Mobile-first absolu** — la cible principale est un Android entrée de gamme (Adreno 308) + iPhone 12+.
> **Accessibilité WCAG 2.2 AAA partout où raisonnable, AA strict minimum.**
> **DA** : « Aura — Curation Flow » (cf. `.claude/design.md`). Liquid Glass partout pour la chrome navigationnelle.

---

## Table des matières

1. [Vue d'ensemble du projet](#1-vue-densemble-du-projet)
2. [Personas et rôles](#2-personas-et-rôles)
3. [Principes UX transversaux](#3-principes-ux-transversaux)
4. [Architecture de navigation](#4-architecture-de-navigation)
5. [Foundation — Auth, Onboarding, Erreurs](#5-foundation--auth-onboarding-erreurs)
6. [Accueil & SEO](#6-accueil--seo-epic-7)
7. [Annonces & Vie de la Paroisse](#7-annonces--vie-de-la-paroisse-epic-2)
8. [Prier (AELF + Homélies + Intentions)](#8-prier-epic-3)
9. [Communauté (Calendrier + Groupes + Bénévolat + Petites annonces + Messagerie)](#9-communauté-epic-4)
10. [Notifications & Newsletter](#10-notifications--newsletter-epic-5)
11. [Profil & Paramètres](#11-profil--paramètres-epic-6)
12. [Modération & Vérification](#12-modération--vérification-epic-6)
13. [Démarches, Équipe, Dons](#13-démarches-équipe-dons-epic-7--8)
14. [Recherche, Feuille paroissiale, Veille obsèques, Légal](#14-recherche-feuille-paroissiale-veille-obsèques-légal-epic-8--9)
15. [Design System Notes](#15-design-system-notes)

---

## 1. Vue d'ensemble du projet

### Mission

Une PWA communautaire mobile-first servant **5 paroisses catholiques de l'ensemble Nîmes Sud-Ouest** : Bethléem, Notre-Dame des Enfants, Caissargues, Saint-Pierre, Saint-Césaire. Sous-projet du diocèse de Nîmes (nimes-catholique.fr). Domaine cible : `nimes-sud.catholique.fr`.

### Promesse de valeur

- **Tout en un** : prier (AELF, homélies, intentions), être informé (annonces, vie paroissiale), participer (calendrier, bénévolat, groupes), entrer en relation (messagerie, équipe, démarches sacramentelles).
- **Multi-paroisse mais filtrable** : à chaque écran un sélecteur de paroisse persistant qui mémorise mon choix.
- **Catholique sans jargon excluant** : on s'adresse autant au pratiquant régulier qu'à quelqu'un qui n'a jamais mis les pieds dans une église.
- **Respectueux** : zéro tracking individuel (Plausible cookie-less), RGPD strict, consentements explicites pour la « vie de la paroisse » (décès/mariages/baptêmes), suppression de compte + export RGPD en 1 clic.
- **Beau et calme** : pas de dark patterns, pas de countdown commercial, pas de pop-ups intrusifs. Ton sobre, accueillant, tutoiement assumé.

### Cible

- **Pratiquant régulier** (40 % attendu) : veut les horaires de messe, les homélies, le calendrier, la feuille paroissiale.
- **Pratiquant occasionnel** (40 %) : veut savoir « quand est la prochaine messe à NDE ? », « comment baptiser mon enfant ? ».
- **Curieux / nouveau venu** (15 %) : démarche « première fois », équipe pastorale visible, accueil non-jargon.
- **Famille endeuillée / contexte sacramentel ponctuel** (5 %) : démarche obsèques urgente, mariage, première communion.

### Plateformes & contraintes

- PWA installable (Android Chrome A2HS auto, iOS Safari manuel via prompt persistant).
- Web Push (Android Chrome) + iOS 16.4+ (uniquement en standalone mode).
- Offline gracieux : lectures du jour, horaires de messe, shell de l'app (service worker Serwist).
- Cible perf : Lighthouse 90+ mobile, navbar 60 fps Adreno 308, init < 200 ms post-hydration.

---

## 2. Personas et rôles

### Rôles techniques (RBAC)

| Rôle                  | Permissions clés                                                                                                                     | Usage typique                                                                            |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| `super-admin`         | Tout. Gestion des rôles. Suspension lift. Cron triggers.                                                                             | Samy (admin technique).                                                                  |
| `pretre`              | Publie homélies, pensées, annonces, vie paroisse, événements sur **toutes** paroisses. Valide vérifications, modère commentaires.    | Curé et prêtres EAP.                                                                     |
| `contributeur`        | Annonces, événements, missions — **limité à sa/ses paroisse(s)**. Workflow draft → review → publish (validé par prêtre).             | Secrétariat paroissial, EAP.                                                             |
| `moderateur`          | Valide commentaires, signalements, comptes en attente. Pas de création de contenu.                                                   | Bénévoles modération.                                                                    |
| `utilisateur-verifie` | Commente, réagit (emoji), envoie messages privés, soumet intentions, s'inscrit aux événements, prend des missions, petites annonces. | Paroissiens identifiés.                                                                  |
| `utilisateur`         | Lecture seule. Pas de commentaire ni messagerie. Pas d'inscription événement.                                                        | Inscrits non vérifiés (passe à `utilisateur-verifie` après workflow ou QR inauguration). |
| `visiteur` (anonyme)  | Tout le contenu public : annonces, horaires, lectures AELF, homélies publiées, démarches, équipe, dons, feuille paroissiale.         | Curieux, fidèles du diocèse.                                                             |

### Personas narratives

- **Marie, 68 ans, fidèle de NDE** — utilise la PWA installée pour lire les lectures du jour le matin, regarder le prochain horaire de messe, et recevoir le digest hebdo le mercredi.
- **Père Olivier, curé** — publie l'homélie du dimanche, fait un signalement, valide une vérification, regarde le dashboard de modération.
- **Sarah, 34 ans, jeune maman** — cherche un baptême, ouvre la page démarche correspondante, contacte la paroisse via le CTA mailto pré-rempli.
- **Lucas, 17 ans, scout** — utilise la messagerie privée pour coordonner une mission de bénévolat, réagit aux annonces avec 🙏.
- **Une famille endeuillée** — appelle directement le 06 08 93 81 07 depuis le bouton rouge de la page « Veille obsèques » (sticky mobile).

---

## 3. Principes UX transversaux

### Identité visuelle « Aura — Curation Flow »

- **Palette de base** : primary `#7A9E7E` (vert sauge), secondary `#4A634D`, tertiary `#79A9A0`, neutral `#E1E5DF`, background dark `#181C19`, text-secondary `#2C3B31`.
- **Typographie** : `Playfair Display` (titres, displays, h1/h2 — sérif élégant) + `Geist` (corps, UI, micro-copies — sans-serif neutre). Polices chargées via `next/font` (zero CLS).
- **Iconographie** : Solar set linéaire (Lucide en fallback). 24px standard, 32px hero, 48px sections clés.
- **Radius** : 2px de base (controls, badges) jusqu'à 12-16px pour cards et grandes surfaces. Pas d'angles vifs.
- **Élévation** : surface élevée + bordure 1px primary (`#7A9E7E`) + shadow douce `0 1px 2px rgba(0,0,0,0.05)`. Pas de drop shadow épaisse.
- **Gradients autorisés** : `bg-gradient-to-br from-white/10 to-transparent`, `from-[#4A634D]/30 to-transparent`. Subtils, jamais flashy.
- **Motion** : 150 ms (micro) ou 300 ms (transitions), easing `cubic-bezier(0.4, 0, 0.2, 1)`. Hover : text, color, transform doux. `prefers-reduced-motion` désactive tout.
- **Mode sombre** : 1er niveau citoyen, pas un afterthought. Dark = `#181C19` background, `#E1E5DF` text primary. Toggle dans `/parametres/apparence` (clair / sombre / auto).

### Navbar Liquid Glass

- Composant **central et persistant** du shell `(frontend)`. **Ne re-render jamais** entre routes intra-groupe.
- Position : **bottom mobile** (au-dessus de `safe-area-inset-bottom`), **left/side desktop**.
- 3 niveaux de rendu :
  - `webgl` : full SDF specular + chromatic aberration + motion shimmer + spring pill tracking (Clay Harmon shader, ~5 KB).
  - `webgl-low` : spring physics simplifiées (swiftshader / llvmpipe / GPU faible).
  - `css-fallback` : `backdrop-filter: blur(40px) saturate(170%)` + `background: rgba(255,255,255,0.45)` + spring pill CSS.
- Détection au mount via `WEBGL_debug_renderer_info`. Si `webglcontextlost` → bascule fallback sans rebuild.
- `prefers-reduced-motion` : springs settle instant, motion shimmer désactivé.
- 5 onglets : **Accueil**, **Prier**, **Communauté**, **Notifications** (avec badge compteur), **Paramètres** (ou profil).
- Slot `NotificationBadge` : compteur isolé via `useSyncExternalStore` + Realtime, **n'invalide pas la navbar**.

### Zero-freeze navigation

- `<Link prefetch>` agressif sur tous les onglets.
- View Transitions API avec fallback `useTransition`.
- Server Components partout où possible, prefetch background des 5 onglets au mount.
- Test E2E Playwright : 60 fps maintenu pendant la transition.

### Mobile-first absolu

- Toutes les vues testées en 360px width (Android entry-level) avant tablette/desktop.
- Touch targets ≥ 44 × 44 px (WCAG 2.5.5).
- `safe-area-inset-*` respecté partout (notch, dynamic island, gesture bar).
- Scroll horizontal autorisé uniquement pour pilules de sélection (fade gradients aux bords).

### Accessibilité WCAG AAA

- **Contraste 7:1** texte normal, 4.5:1 large texte. Tests automatisés (axe-core, Pa11y).
- Focus visible 2px outline + offset 2px, couleur primary. **Jamais** `outline: none` sans alternative.
- Navigation clavier complète : arrow keys dans tablists, Esc ferme modals, tab order logique.
- ARIA : `aria-label` sur tous les boutons iconiques, `aria-live` polite/assertive sur toasts, `role="tablist"` + `aria-selected`.
- Taille de texte de base 16px, ajustable 16-22px via `/parametres/apparence`.
- Lecteur d'écran : transcripts manuels VoiceOver/TalkBack archivés `docs/audits/a11y-screen-reader-transcripts/`.

### PWA & offline

- Service Worker (Serwist) : précache shell, lectures AELF (24h SWR), horaires paroisses (24h SWR), annonces récentes (1h SWR), images (30j CacheFirst), polices (30j CacheFirst).
- Page `/offline` précachée, servie en cas de fallback (illustration apaisante + liens « Accueil » et « Prier »).
- `<OfflineBanner>` haut de page si `navigator.onLine === false`.
- `<UpdateBanner>` si nouveau SW installé en background → propose rechargement.
- iOS install prompt : bandeau fixed bottom (au-dessus navbar) si `isIos && !isStandalone && !isInAppBrowser`. Dismiss 14j cookie + DB. Alternative « Digest email » + détection FB/IG/TikTok IAB → bandeau d'ouverture Safari.

### Skeleton screens

- **Jamais de spinner brut** (sauf processing bouton audio etc.).
- Skeletons aux dimensions exactes des items réels (évite layout shift).
- Pour chaque liste : 6 squelettes par défaut, dans une `<Suspense>` boundary.

### Bandeaux dismissibles (home)

| Bandeau                       | Stockage                                                                       | Durée                              |
| ----------------------------- | ------------------------------------------------------------------------------ | ---------------------------------- |
| `NotifBanner` (proposer push) | Cookie `home_notif_banner_dismissed_at`                                        | 6 h                                |
| `SigninBanner` (se connecter) | Cookie `home_signin_dismissed_at`                                              | 7 j                                |
| `WelcomeToast` (bienvenue)    | `localStorage.welcomeShown=<userId>`                                           | Permanent                          |
| iOS install prompt            | Cookie `iosInstallPromptDismissedAt` + DB `utilisateurs.iosInstallDismissedAt` | 14 j (rappel doux après 5 visites) |

---

## 4. Architecture de navigation

### Layout racine `app/(frontend)/layout.tsx`

```
┌─────────────────────────────────────────────────┐
│ <html data-theme data-text-size data-density>  │ ← Anti-flash script <head>, applique cookie aura_theme
│ <OfflineBanner> (si !online)                    │
│ <UpdateBanner> (si SW update)                   │
│ <SearchBar> (desktop inline, mobile bouton icône)│
│ <ParishSelector> (sticky sous-navbar, pilules)  │
│                                                 │
│   {children}  ← contenu de chaque page          │
│                                                 │
│ <iOSInstallPrompt> (bandeau conditionnel)       │
│ <NavbarShell> (Liquid Glass, bottom mobile)     │
│ <Toaster> (sonner)                              │
│ </html>                                         │
└─────────────────────────────────────────────────┘
```

### Onglets navbar (5 slots)

| Slot | Icône              | Route            | Visible si                   |
| ---- | ------------------ | ---------------- | ---------------------------- |
| 1    | Maison (Solar)     | `/`              | Toujours                     |
| 2    | Bougie / Croix     | `/prier`         | Toujours                     |
| 3    | Personnes          | `/communaute`    | Toujours                     |
| 4    | Cloche + badge     | `/notifications` | Toujours (badge si connecté) |
| 5    | Engrenage / Avatar | `/parametres`    | Toujours                     |

### Sélecteur de paroisse (sticky sous-navbar)

- Affiché sur **toutes** les pages du groupe `(frontend)`.
- Pilule **« Toutes »** en premier, puis les 5 paroisses triées par `ordre`.
- Chaque pilule : cercle ⌀ 8 px de couleur paroisse + `nomCourt`.
- Sync `localStorage` + `URL ?paroisse=<slug>` + `ParishContext` (zero re-render parent).
- Mobile : scroll horizontal sans scrollbar, fade gradients aux bords.
- ARIA `role="tablist"` / `tab` / `aria-selected`, nav clavier `←/→/Home/End/Enter/Space`.

### Arborescence des routes

```
/                                            Accueil orchestré
/connexion                                   Magic Link + Google
/auth/callback                               Callback OAuth
/onboarding                                  Flow 4 écrans (valeur, paroisse, notifs, légal)
/offline                                     Page hors-ligne (précachée)

/prier                                       Lectures du jour + Saint + couleur liturgique
/prier/homelies                              Liste homélies + filtres
/prier/homelies/[slug]                       Détail + audio player + transcript
/prier/intentions                            Form intention + feed validé

/communaute                                  Hub communauté (4 cards)
/communaute/calendrier                       Calendrier custom (agenda / mois)
/communaute/calendrier/[slug]                Détail événement + inscription
/communaute/groupes                          Annuaire groupes
/communaute/groupes/[slug]                   Mini-espace groupe
/communaute/benevolat                        Tableau missions
/communaute/benevolat/[slug]                 Détail mission
/communaute/annonces                         Petites annonces paroissiens
/communaute/annonces/[slug]                  Détail petite annonce

/annonces                                    Feed annonces (alternative à home feed)
/annonces/[slug]                             Détail annonce
/vie-paroisse                                Liste publique vie paroisse (RGPD-aware)

/notifications                               Centre in-app groupé

/parametres                                  Hub (6 cards)
/parametres/profil                           Édition profil
/parametres/notifications                    Préférences granulaires
/parametres/apparence                        Thème, taille texte, densité, motion
/parametres/calendriers                      Tokens iCal personnels
/parametres/confidentialite                  Visibilité, messagerie, bloqués, cookies, vocal
/parametres/compte                           Suppression + export RGPD
/parametres/verification                     Demande de vérification

/messagerie                                  Inbox + threads
/messagerie/[conversationId]                 Thread

/paroisses/[slug]                            Page SEO paroisse
/equipe                                      Trombinoscope ensemble pastoral
/equipe/[slug]                               Profil public (prêtre/EAP/laïc)
/demarches                                   Hub démarches catholiques (8)
/demarches/[slug]                            Détail démarche + CTA contact
/dons                                        Page dons (6 canaux + missions)
/recherche                                   Page résultats Meilisearch
/veille-obseques                             Urgence obsèques 06 08 93 81 07

/newsletter                                  Inscription newsletter publique
/newsletter/confirmation-reussie             Confirmation double opt-in
/newsletter/desabonnement                    Bouton désabonnement
/newsletter/desabonne                        Confirmation désabo

/mentions-legales
/cgu
/politique-de-confidentialite

/admin                                       Payload CMS (route group (payload))
/admin/moderation                            Dashboard modération custom view
/admin/qr-codes                              Génération QR inauguration
/admin/digest                                Aperçu digest hebdo
```

### États globaux

| État utilisateur                       | Navbar                                                        | Accès                                                             |
| -------------------------------------- | ------------------------------------------------------------- | ----------------------------------------------------------------- |
| Anonyme                                | 5 onglets. Notifications → invite à se connecter.             | Contenu public uniquement. CTA « Connexion » dans bandeau signin. |
| Connecté non-vérifié                   | 5 onglets + onboarding requis si CGU obsolète.                | Lecture + intentions. Pas de commentaire/messagerie/inscription.  |
| Connecté vérifié                       | 5 onglets + badge notifs.                                     | Toutes interactions.                                              |
| Staff (prêtre/contributeur/modérateur) | 5 onglets + lien `/admin` discret dans hub paramètres.        | `/admin` Payload + dashboard modération + custom views.           |
| Suspendu                               | 5 onglets, badge « Suspendu jusqu'au X » dans hub paramètres. | Lecture seule, banner explicatif.                                 |

---

## 5. Foundation — Auth, Onboarding, Erreurs

### Écran `/connexion` (Story 1.17)

- **Objectif** : connecter ou créer un compte en 30 s, sans friction.
- **Layout** :
  - Hero compact : logo diocèse + titre `Bienvenue à Nîmes Sud-Ouest` (Playfair, h1).
  - Sous-titre court : `Connecte-toi pour participer à la vie de ta paroisse.` (Geist, body-md).
  - Bloc principal centré (max-w-md) :
    - Champ email + bouton **« Recevoir un lien magique »** (CTA primary).
    - Séparateur `ou`.
    - Bouton **« Continuer avec Google »** (CTA secondary, icône Google).
    - Mention `Apple plus tard`.
  - Footer : lien `Politique de confidentialité` · `CGU`.
- **États** :
  - **Idle** : champ vide.
  - **Sending** : bouton disabled + spinner inline + texte `Envoi du lien…`.
  - **Sent** : carte succès `Vérifie ta boîte email — le lien expire dans 1 heure`. CTA `Renvoyer (30s)`.
  - **Error** : toast rouge `Impossible d'envoyer le lien` + détail.
- **Comportements** : rate limit 5/IP/10 min (KV). Honeypot anti-bot. Email lower-cased.

### `/auth/callback` (Story 1.17)

- Loader skeleton centré + texte `Connexion en cours…`.
- En arrière-plan : exchange du token, création/synchro user Payload, redirect vers `next` ou `/`.
- Si erreur : redirect `/connexion?error=...` avec message clair.

### `/onboarding` (Story 7.3 — 4 écrans)

- **Layout commun** : carte centrée full-bleed mobile, max-w-md desktop. Barre de progression 4 étapes en haut. Bouton `Passer` discret top-right (sauf étape 4).
- **Étape 1 — Valeur** : illustration apaisante + titre `Tout ton ensemble paroissial dans une seule app` + 3 bullets (Prier · Participer · Être informé). CTA `Continuer`.
- **Étape 2 — Paroisse** : titre `Quelle paroisse fréquentes-tu ?` + grille 2x3 de cartes paroisses (logo, nom, adresse courte, couleur). Skippable (paroisse `null`).
- **Étape 3 — Notifications** :
  - Si **Android Chrome** : bouton `Activer les notifications` (déclenche `Notification.requestPermission()`).
  - Si **iOS standalone** : idem.
  - Si **iOS non-installé** : instructions visuelles `Partager → Sur l'écran d'accueil`, screenshot + bouton `Plus tard`.
  - Toggle alternatif `Recevoir le digest hebdo par email`.
  - Skippable.
- **Étape 4 — Légal (no-skip)** :
  - Texte court explicatif.
  - 2 checkboxes décochées par défaut : `J'accepte les CGU` (lien \_blank) + `J'accepte la politique de confidentialité` (lien \_blank).
  - Bouton `Terminer` **désactivé** tant que les 2 cases ne sont pas cochées.
- **State machine** : `localStorage.onboardingSkipped` si passé. POST `/api/onboarding/complete` met à jour `paroisse`, `acceptedCguVersion`, `acceptedConfidentialiteVersion`. Anti-replay si versions obsolètes.
- **Middleware** : redirige `/onboarding?next=<path>` si CGU/conf non acceptés (sauf routes exemptes : `/connexion`, `/auth`, `/legal`, `/api`, `/admin`, `/offline`, assets).

### `/offline` (Story 1.16 / PWA)

- Illustration douce (icône bougie ou paroisse).
- Titre `Tu es hors connexion` + body `Voici ce qui reste disponible :`.
- 2 cards : `Accueil` (lien `/`) · `Lectures du jour` (lien `/prier`) — chargées depuis SW cache.

### Erreurs globales

- `/404` (`not-found.tsx`) : illustration + titre `Cette page n'existe pas` + CTA `Retour à l'accueil`.
- `/500` (`error.tsx`) : illustration + titre `Une erreur est survenue` + body `Nous avons été notifiés. Tu peux réessayer.` + bouton `Réessayer` (déclenche `reset()`) + lien `Accueil`.
- `global-error.tsx` : fallback en cas de crash du layout.
- Logs côté pino + Logtail + Sentry (story 9.1).

---

## 6. Accueil & SEO (Epic 7)

### `/` Page d'accueil orchestrée (Story 7.1)

Server Component `dynamic = 'force-dynamic'`. Orchestration `Promise.all` de 5 sources.

#### Ordre vertical (AC-1)

1. **HomeHero** — titre paroisse + sélecteur (via `ParishProvider` du layout) + bloc `<NextMassCountdown>`.
2. **TodayLiturgicalStrip** — strip horizontal compact : intention du jour · saint du jour · première lecture (résumé 1 ligne).
3. **HomeFeed** — feed mixte (annonces + événements à venir 14j + homélies 30j passés) trié `sortDate` DESC.
4. **VieParoisseSectionGuarded** — conditionnel (consentement publication + non vide).
5. **HomeEntryCard** × 3 — Prier · Communauté · Démarches (cards illustrées + accent color).
6. **SiteFooter**.

#### HomeHero — Bloc prochain horaire (Story 7.2)

- Carte large pleine largeur, couleur teintée par la paroisse active.
- **Si paroisse sélectionnée** : `Prochaine messe à <Nom>` + jour + heure + lieu (raccourci).
- **Si « Toutes »** : `Prochaine messe dans ton ensemble` + paroisse trouvée la plus proche.
- **Countdown vivant** : `dans 2 h 14 min`, mis à jour côté client (interval 60s), bascule `Bientôt` si < 90 min, `En cours` si dans la fenêtre.
- **Détection spéciale** : `1er vendredi à NDE`, `Vigile pascale`, `Messe de Toussaint`, etc. → badge couleur (violet pour « spéciale ») + lien vers détail événement si présent.
- Couleur liturgique du jour : pastille colorée à droite (vert ord., violet avent/carême, blanc Pâques/Noël, rouge martyrs/Pentecôte, rose Gaudete/Laetare).
- Saint/fête du jour : sous-titre `Sainte Thérèse de Lisieux` (cliquable → page saint si disponible).
- États : finished → masqué (composant downstream choisit le suivant). Aucune messe < 14j → null (alerte Sentry).

#### TodayLiturgicalStrip

- 3 mini-cards horizontales scrollables mobile, 3 col grid desktop.
- Card 1 — **Intention du jour** : icône bougie + 1 ligne extraite + auteur initiales. Rotation aléatoire parmi les intentions approuvées 30 derniers jours.
- Card 2 — **Saint du jour** : avatar saint (illustration domaine public) + nom + 1 ligne descriptive. Source : AELF + catalogue saints.
- Card 3 — **Lectures du jour** : citation 1ère lecture (max 3 lignes) + lien `Lire les lectures` → `/prier`.

#### HomeFeed

- Liste chronologique inverse mixée (annonces / événements à venir / homélies récentes).
- Filtré par `?paroisse=<slug>` (toutes par défaut).
- Pagination cursor base64url `{date, id}`.
- Server Component pour la première page, Server Action `loadMoreHomeFeed` pour le scroll infini.
- Card unifiée mais badge type (`Annonce` / `Événement` / `Homélie`) + couleur paroisse.

#### HomeEntryCard × 3

- Card moyenne 1 col mobile, 3 col desktop.
- Visuel illustré + titre + 1 sous-ligne + flèche chevron.
- Couleurs : Prier (violet doux), Communauté (vert primary), Démarches (orange doux).

#### Bandeaux conditionnels

- `NotifBanner` haut de page : `Active les notifications pour ne rien manquer.` — boutons `Activer` + `Plus tard` (dismiss 6h).
- `SigninBanner` : `Connecte-toi pour réagir et participer.` — bouton `Connexion` (dismiss 7j).
- `WelcomeToast` post-onboarding : toast Sonner positif `Bienvenue, <prénom> ! 🕊️`.

#### États

- Empty feed : illustration apaisante + `Aucune annonce pour <paroisse> pour le moment.`
- Loading : skeleton hero + strip + 6 cards feed.
- Offline : banner haut + feed cached SW.

---

### `/paroisses/[slug]` Page SEO paroisse (Story 7.6)

ISR `revalidate: 1800`, pré-rendue pour les 5 paroisses.

| #   | Section                | Contenu                                                   |
| --- | ---------------------- | --------------------------------------------------------- |
| 1   | `ParishHero`           | Photo couverture (next/image priority) + nom + adresse    |
| 2   | `NextMassCountdown`    | Réutilisé depuis home                                     |
| 3   | `HorairesTable`        | Été / Hiver, indication active                            |
| 4   | `LexicalDescription`   | Description paroissiale (Lexical → React natif)           |
| 5   | `ParishStaticMap`      | Static map OSM (lazy `<img>`) + lien Google Maps fallback |
| 6   | `EapPreview`           | 3-5 membres EAP avec mini-avatars                         |
| 7   | Annonces récentes × 6  | `AnnonceCard`                                             |
| 8   | Événements à venir × 6 | `EventTeaserCard`                                         |
| 9   | `DemarchesCta`         | Bouton vers `/demarches?paroisse=<slug>`                  |
| 10  | Contact                | tel + email paroisse (sanitized)                          |
| 11  | `SiteFooter`           | —                                                         |

SEO : Schema.org `Church` + `BreadcrumbList`. OG image dérivée du hero.

### `/equipe` Trombinoscope (Story 7.10) — voir section 13.

---

## 7. Annonces & Vie de la Paroisse (Epic 2)

### Sélecteur de paroisse (Story 2.1)

Décrit en section 4 — sub-bar sticky, pilules avec cercle couleur + nomCourt, sync localStorage + URL + context.

### Feed d'annonces (Story 2.4)

- **Route** : `/annonces` (alternative à home feed) + intégré dans `HomeFeed`.
- **Layout** : liste verticale d'`AnnonceCard` (full-width mobile, 2 col tablet, 3 col desktop).
- **Filtres** :
  - Paroisse via ParishSelector.
  - Toggle `Récentes` / `Toutes`.
- **Pagination cursor** sur `publishedAt + id`.
- **Card** : image (16:9 si présente), badge paroisse (pastille couleur), titre Playfair, extrait auto (200 chars), date relative, auteur (avatar + nom), compteurs réactions et commentaires (icônes).
- **États** : empty (`Aucune annonce`) / loading (6 skeletons) / offline (cached).

### Détail d'annonce `/annonces/[slug]` (Story 2.5)

- **Layout** :
  - Breadcrumb `Accueil > Annonces > <titre>`.
  - Hero : image full-bleed (si présente, ratio 21:9), titre Playfair h1, badge paroisse, date publication, auteur (avatar + nom + fonction).
  - Corps : Lexical render sanitisé (h2/h3, paragraphes, listes, citations, liens, images embarquées).
  - `<ReactionsSection>` : 4 emojis horizontaux (🕊️ 🙏 ❤️ ✝️) avec compteurs en temps réel (Supabase Realtime).
  - `<CommentsSection>` : commentaires 1 niveau, édition 5 min, suppression, signalement.
  - Bouton partage : copier lien · WhatsApp · email · navigator.share API.
  - Liens connexes : 3 autres annonces de la paroisse.
- **OG metadata** : title, description, og:image (image annonce), Twitter card.
- **Workflow** : draft / review / published. Visible publiquement uniquement `published`.

### Réactions emoji (Story 2.6)

- 4 boutons emoji ordonnés : 🕊️ 🙏 ❤️ ✝️.
- Compteur agrégé par emoji (vide si 0). Bouton actif si user a déjà réagi (ring + fond teinté).
- Optimistic update au clic, rollback si erreur DB. Debounce 300 ms.
- Realtime Supabase : updates en direct, pause si onglet caché (`visibilitychange`).
- Anonyme : compteurs visibles read-only, clic → toast `Connecte-toi pour réagir`.
- ARIA : `aria-pressed`, `aria-label="Réagir avec colombe"`, emojis `role="img" aria-hidden="true"`.

### Commentaires (Story 2.7)

- **Form en bas de page** : textarea (max 1000 chars) + bouton `Publier`. Compteur caractères. Anti-spam : rate limit + filtre badwords-fr.
- **Item commentaire** : avatar + nom + date relative + texte (Lexical minimal) + actions (Éditer 5 min · Supprimer · Signaler).
- **Édition 5 min** : si `createdAt > now - 5 min` ET auteur → bouton `Éditer` ouvre textarea inline.
- **Suppression** : confirm dialog Radix AlertDialog.
- **Vérifié uniquement** : utilisateur non-vérifié voit le form désactivé + CTA `Vérifie ton compte pour commenter`.
- **`allowComments: false`** sur le profil cible → form masqué.
- **Bloqué** : commentaires des utilisateurs bloqués masqués (filtrage feed).

### Signalement (Story 2.8)

- Bouton `Signaler` discret dans le menu kebab d'un commentaire/annonce.
- Modal Radix Dialog :
  - Sélecteur de motif : `Spam · Harcèlement · Contenu inapproprié · Autre`.
  - Textarea optionnelle (200 chars).
  - Bouton `Envoyer le signalement`.
- Confirmation toast : `Merci, ton signalement va être examiné.`
- Crée un ticket `moderation-tickets` (status `en_attente`).

### Filtre badwords-fr (Story 2.9)

- Filtre éditable dans Payload (`/admin/badwords`).
- `beforeChange` : si match → ajoute flag `aModerer: true` sur le commentaire, encore publié mais visible dans dashboard modération.

### Workflow éditorial draft → review → publish (Story 2.3)

- **Contributeur** crée annonce en `draft`. Bouton `Soumettre pour relecture` → status `review` + email/notif au prêtre.
- **Prêtre** voit dans `/admin` la liste `review` → relit, peut éditer, clic `Publier` ou `Renvoyer en draft` avec commentaire.
- **Publication** : status `published`, `publishedAt = now`, déclenche hooks `afterChange` (notif push, digest, sync WP stub, feuille paroissiale debounce).
- UI Payload customisée : badge couleur status, filtre rapide, action button.

### Vie de la Paroisse (Stories 2.10, 2.11)

- **Collection** : `vie-paroisse` (décès, mariages, baptêmes).
- **Champs** : type, nomPrincipal, nomSecondaire (mariages), dateEvenement, paroisse, prêtre célébrant, description, photo, `consentementPhoto`, `consentementPublication`.
- **RGPD** :
  - `consentementPhoto: false` → photo **jamais** exposée publiquement, même si publié.
  - `consentementPublication: false` → seul prénom + initiale du nom (`Marie D.`).
- **Section accueil** : si `consentementPublication: true` ET items récents → section dédiée `Notre paroisse` avec 3 derniers items + lien `Voir tous`.
  - Items : icône (cœur pour mariage, croix pour décès, eau pour baptême) + nom affiché + date format long + paroisse.
- **Toggle utilisateur** (paramètres confidentialité) `vieParoisseDisplay` : `invisible` / `initial` / `full` — contrôle l'affichage du **nom de l'utilisateur courant** dans la vie de la paroisse.
- **Page `/vie-paroisse`** : feed dédié, filtré par type + paroisse + année, avec respect RGPD.

---

## 8. Prier (Epic 3)

### `/prier` Lectures du jour (Story 3.2)

- **Server Component**. Background `Aura` doux (pas blanc pur), lecture confortable (interligne 1.6, 18px mobile, max-w-prose).
- **Layout** :
  - Hero : `Aujourd'hui, <jour> <date>` (Playfair h1) + `<CouleurLiturgiqueBadge>` (pastille couleur + label `Temps ordinaire`).
  - **Saint du jour** : carte horizontale avec avatar saint (illustration), nom Playfair, description courte 2 lignes, date de fête.
  - **Lectures** (du client AELF cache 24h) :
    - 1ère lecture (titre + référence + texte Lexical/HTML formaté).
    - Psaume (responsorial avec antienne en `<strong>`).
    - 2ème lecture (dimanche).
    - Évangile (mis en valeur, fond légèrement teinté).
  - **Fallback** : si API AELF down → iframe AELF directe (avec disclaimer).
  - Mode sombre : gris clair sur noir doux (anti-éblouissement prière du soir).
- **CouleurLiturgiqueBadge** : map `vert → bg-green-100 border-green-300 text-green-800` (et variantes pour violet, blanc, rouge, rose, noir). Dark mode aussi adapté.
- SEO : title `Prier aujourd'hui — Nîmes Sud-Ouest`.

### Calendrier liturgique annuel (Story 3.3)

- Palette adaptée saison : Avent (violet), Noël (blanc/or), Carême (violet), Pâques (blanc/or), Pentecôte (rouge), Temps ordinaire (vert), Toussaint (blanc).
- Token CSS `[data-liturgical-season='avent'] { --color-primary: ... }` appliqué sur `<html>` en SSR.
- Option utilisateur dans `/parametres/apparence` : `Suivre la palette liturgique` (toggle).

### `/prier/homelies` Liste homélies (Story 3.5)

- **Layout** : liste verticale (1 col mobile, 2 col desktop) de `HomelieCard`.
- **Filtres** : paroisse (ParishSelector) + select prêtre (dropdown filtre).
- **Pagination cursor** sur `date DESC`.
- **Card** : titre Playfair, prêtre (avatar + nom), date, paroisse badge, durée audio si présent (`8 min`), icône casque audio si audio, extrait 2 lignes.
- États : empty / loading 6 skeletons.

### `/prier/homelies/[slug]` Détail homélie (Story 3.6)

- **Layout** :
  - Breadcrumb.
  - Header : titre Playfair h1, prêtre, date, paroisse, durée.
  - `<CustomAudioPlayer>` (Client) : barre de progression Radix Slider, boutons play/pause Lucide, volume, vitesse 0.5x/1x/1.25x/1.5x/2x, skip ±15s, download audio (si autorisé).
    - A11y : keyboard nav complète, space = play/pause, flèches = seek, aria-labels FR.
    - Loading lazy via `next/dynamic`.
  - Transcript (Lexical render) — collapsible default si très long.
  - Actions : partage, réactions emoji (réutilise `<ReactionsSection>`), bouton `S'abonner aux homélies` (push notif story 3.10).
- SEO : title `Homélie du <date> — <prêtre>`, OG image dérivée, description = début transcript.
- Push notification automatique sur nouvelle homélie (sub-section notifications).

### `/prier/intentions` Intentions de prière (Story 3.8)

- **Layout** :
  - Hero : titre `Confier une intention de prière` + texte explicatif court.
  - `<IntentionForm>` (Client, react-hook-form + Zod) :
    - Textarea intention (max 500 chars, compteur).
    - Checkbox `Rester anonyme` (cochée par défaut) → masque/affiche champ prénom.
    - Champ prénom (conditionnel).
    - Paroisse sélectionnée (auto depuis ParishContext, modifiable).
    - Bouton `Confier mon intention`.
  - Toast succès : `Ton intention a été confiée, elle sera publiée après relecture 🕊️`.
  - **`<IntentionsFeed>`** (Server Component) : carte sobre `Aura soft design` avec icône bougie + intention + auteur (ou `Anonyme`) + date + paroisse.
  - Pagination simple (limit 50).
- **Modération** : status `pending → approved | rejected`. Seules `approved` affichées publiquement.
- **Rate limit** : 3 intentions/jour/IP (KV).
- **Server Action** `soumettreIntention` (PAS endpoint API).

### Intention du jour rotation (Story 3.9)

- Bloc carte sur accueil (sub-`TodayLiturgicalStrip`).
- Sélection : random parmi intentions `approved` des 30 derniers jours.
- Couleur fond teintée selon paroisse, icône bougie animée (pulse subtil, respecte reduced-motion).

### Push notification nouvelle homélie (Story 3.10)

- Au moment où une homélie passe `draft → published`, hook `afterChange` enfile une notif push pour les utilisateurs ayant opt-in `byType.homelie.push` ET (suivant la paroisse OU `byParoisse[slug].enabled`).
- Notification : titre `Nouvelle homélie de <prêtre>` + body extrait 50 chars + URL `/prier/homelies/<slug>`.

---

## 9. Communauté (Epic 4)

### `/communaute` Hub (page parente)

- **Layout** :
  - Hero : titre `La communauté` + sous-titre `Calendrier, groupes, bénévolat, petites annonces.`
  - Grille 2x2 de cards (1 col mobile) :
    - **Calendrier** (icône calendrier) → `/communaute/calendrier`.
    - **Groupes** (icône personnes) → `/communaute/groupes`.
    - **Bénévolat** (icône cœur main) → `/communaute/benevolat`.
    - **Petites annonces** (icône bulle) → `/communaute/annonces`.
  - Card supplémentaire si connecté : **Messagerie** → `/messagerie`.
- Cards illustrées, accent color par section.

### `/communaute/calendrier` (Story 4.2)

- **Server Component**, `revalidate = 900`.
- **Vues** :
  - **Agenda** (défaut mobile) : liste chronologique groupée par jour (`Aujourd'hui`, `Demain`, `Mer. 17 mai`).
  - **Mois** (grille 7×5/6) : cellules jour avec points couleur par catégorie distincte (max 3, sinon `+N`). Clic jour → liste sous la grille.
- **Toggle vue** : ToggleGroup `Agenda | Mois` en haut, sync URL `?vue=`. Wrappé en `<Suspense>`.
- **Filtres** : ParishSelector. Vue mois : navigation `← Mois précédent | <Nom mois> | Mois suivant →` (sync URL `?mois=YYYY-MM`).
- **Items chargés** : `Evenements` + expansion RRULE 6 mois (rrule.js), enrichis catégories spéciales (`1er vendredi NDE`, etc.).
- **EvenementCard** : titre, heure HH:MM, lieu icône MapPin, badge catégorie couleur, badge `categorieSpeciale` (violet), lien détail.
- **Chargement plus** : Server Action cursor sur `dateDebut`, +30 jours.
- **Offline** : message banner `Mode hors-ligne — derniers événements affichés`.
- **A11y** : `role="grid"` + `gridcell`, `aria-label="<Jour> <Date> : N événement(s)"`, nav clavier mois ← →.
- **États** : empty (`Aucun événement à venir`), loading skeleton agenda 6 lignes / grille grisée mois.

### `/communaute/calendrier/[slug]` Détail événement (Story 4.4)

- **Layout** :
  - Breadcrumb.
  - Hero : titre événement (Playfair h1), date format long, heure, lieu (lien Google Maps si `lieuGps`), badges catégorie + spéciale, photo si présente, paroisse(s) concernée(s).
  - Description Lexical sanitisé.
  - Bouton `Ajouter au calendrier` → dropdown : Apple (.ics download), Google Calendar (deeplink), Copier lien.
  - **`<EventInscriptionPanel>`** (Client) :
    - Si `inscriptionActive: false` ou passé/annulé → masqué.
    - Non connecté → `Se connecter pour s'inscrire`.
    - Connecté + non-inscrit : form `<select>` adultes (1-20) + `<select>` enfants (0-20) + CTA `S'inscrire` (useFormStatus pending). Compteur `N places restantes` / `Places limitées` / `Places non limitées`.
    - Inscrit : `Tu es inscrit·e : X adultes, Y enfants` + bouton `Annuler` (AlertDialog Radix de confirmation).
  - Lien `Retour au calendrier`.
- **Inscription non-nominative** : seul le nombre. Pas de noms d'accompagnants.
- **Rate limit** : 10 inscriptions/10 min/IP, idem annulations.
- **Email confirmation** (Story 4.5, optionnel selon coût) : Resend, template inscription.

### Endpoints .ics (Story 4.3)

- `/api/calendar/[paroisse].ics` : flux iCal public, événements paroisse + horaires de messe + vie paroisse.
- `/api/calendar/liturgique.ics` : calendrier liturgique annuel.
- `/api/calendar/perso/[token].ics` : flux personnel (tokens privés révocables — voir paramètres calendriers).
- VTIMEZONE Europe/Paris obligatoire (sinon décalage Outlook).
- UID stable `<source>-<id>-<rrule-hash>@nimes-sud.catholique.fr`.

### `/communaute/groupes` Annuaire (Story 4.6)

- Server Component, `revalidate = 3600`.
- **Filtres** : ParishSelector + chips horizontaux catégorie (chorale, catéchèse, scouts, EAP, équipes-notre-dame, saint-vincent, jeunes, seniors, service, liturgie, autre).
- **Grille** : 1 col mobile, 2 col md, 3 col lg.
- **GroupeCard** : image 1:1 (WebP, fallback initiales colorées), nom Playfair, badge catégorie, pastille paroisse, nom responsable (pas d'email/tél anti-spam).
- États : empty / loading 6 skeletons.

### `/communaute/groupes/[slug]` Mini-espace groupe (Story 4.6)

- Header : image plein-format, nom h1, paroisse, catégorie.
- Description Lexical sanitisée.
- Section Responsable : nom seul si anonyme, email/tél visibles uniquement si user connecté + vérifié.
- Documents : liste téléchargements (PDF, image, autre) avec icône type.
- Bouton `Rejoindre ce groupe` : mailto responsable si visible, sinon lien messagerie privée (si vérifié) ou CTA `Se vérifier`.
- Breadcrumb `Accueil > Communauté > Groupes > <Nom>`.

### `/communaute/benevolat` Tableau missions (Story 4.7)

- Server Component, `revalidate = 1800`.
- **Filtres** : ParishSelector + statut (`toutes | ouverte | urgente`) + catégorie.
- Tri : urgentes d'abord, puis `dateDebut ASC NULLS LAST, createdAt DESC`.
- **MissionCard** :
  - Titre Playfair, paroisse pastille, badge catégorie, **badge URGENT rouge** si `urgence: urgente`.
  - Compétences (chips, max 5).
  - Places restantes (`X places restantes` / `Pourvue`).
  - Date si ponctuelle.
  - Statut visuel.
  - `<MissionCta>` (voir détail).
- États : empty / loading 6 skeletons.

### `/communaute/benevolat/[slug]` Détail mission (Story 4.7)

- Header : titre, paroisse, description Lexical, compétences, dates, contact organisateur (masqué si non-connecté).
- Section `Personnes engagées` : **uniquement le nombre** (RGPD, pas de noms publiquement).
- **`<MissionCta>`** :
  - Non connecté → `Se connecter pour s'engager`.
  - Non vérifié → `Compte à vérifier pour participer`.
  - Vérifié + ouverte + pas volontaire → bouton `Je veux aider` (useTransition + spinner).
  - Vérifié + déjà volontaire → `Tu es volontaire ✓` + bouton `Me retirer` (AlertDialog).
  - Pourvue → `Mission pourvue` (disabled).
  - Annulée/terminée → badge sans CTA.
- 404 si annulée/terminée/inconnue.
- Notification (Story 4.8) : si nouvelle mission paroisse de l'utilisateur ET `byType.mission.push === true` → push.

### `/communaute/annonces` Petites annonces paroissiens (Story 4.9)

- **Modération renforcée** : double validation (modérateur + prêtre paroisse). Filtre badwords strict + alerte modération.
- **Catégories** : `don | vente | service | recherche | covoiturage | autre`.
- **Grille** : 1/2/3 col responsive de `PetiteAnnonceCard`.
- **Card** : image (16:9 si présente), titre, catégorie chip, paroisse pastille, date, auteur initiales (privé `vieParoisseDisplay='initial'`).
- **Détail** `/communaute/annonces/[slug]` : description + bouton `Contacter l'auteur` → messagerie privée préremplie (si vérifié, sinon CTA `Se vérifier`).
- **Form création** (réservé `utilisateur-verifie`) : titre, catégorie, paroisse, description (Lexical light), photo upload optionnelle, durée affichage (7/14/30 jours).

### `/messagerie` Messagerie privée (Story 4.10)

- **Inbox** :
  - Header : titre `Mes messages` + badge unread total.
  - Liste verticale de threads triés par `last_message_at DESC` :
    - Avatar interlocuteur + nom + dernier message preview 100 chars + date relative + badge unread count.
  - Search input `Rechercher un interlocuteur ou un message`.
  - Empty state : illustration + `Aucun message pour le moment. Tu peux contacter un paroissien depuis sa fiche ou une petite annonce.`
- **Thread** `/messagerie/[conversationId]` :
  - Header : avatar + nom + paroisse + bouton kebab (Bloquer, Signaler, Quitter).
  - Liste messages : bulle alignée gauche (autre) / droite (soi), date subtile, état lu (✓✓), avatar à gauche de chaque bulle.
  - **Realtime** Supabase : INSERT/UPDATE en direct. Pause si onglet caché.
  - Input bas : textarea autosize + bouton envoyer (CTA primary), max 2000 chars, compteur.
  - États : loading thread skeleton, empty (`Aucun message — démarre la conversation`).
- **Sécurité messagerie** :
  - Vérifié uniquement (`utilisateur-verifie`+).
  - `privacyPrefs.messageFromWhom` : `nobody | paroisse | verifies` → contrôle qui peut écrire à qui.
  - Blocage symétrique (`BlockedUsers`) : aucun message ne passe dans les 2 sens, silencieux.
  - Modos/super-admins : toujours autorisés.

### Modération messagerie (Story 4.11)

- **Signalement message** : kebab message → `Signaler` → modal motif + textarea → ticket modération.
- **Bloquer utilisateur** : depuis profil ou thread → AlertDialog confirmation → ajout `BlockedUsers`.
- **Liste bloqués** : dans `/parametres/confidentialite` → section `Personnes bloquées`, débloquer 1-clic.

---

## 10. Notifications & Newsletter (Epic 5)

### `/notifications` Centre in-app (Story 5.3)

- **Server Component** SSR première page (20 items) + `unreadCount`.
- **Layout** :
  - Header : titre `Notifications` + compteur unread + bouton `Tout marquer comme lu` (POST `/api/notifications/read-all`).
  - Tabs : `Toutes` / `Non lues` (sync URL `?filter=`).
  - **Groupage temporel** : `Aujourd'hui`, `Cette semaine`, `Plus ancien`.
  - **Groupage fonctionnel** : si ≥ 2 items même `groupKey` → carte compacte `3 nouvelles annonces — Bethléem` + chevron expand.
  - **Item** :
    - Icône type (annonce, homélie, événement, mission, intention, commentaire, message, modération, système — cohérentes design tokens).
    - Title + body 1-2 lignes truncate.
    - Timestamp relatif (`il y a 3 h`, `hier`, `mar. 2 mai`).
    - Lien `<Link>` vers `notification.url` qui marque comme lu (optimistic).
    - **Unread** : pastille violet `--accent-primary`, fond légèrement teinté.
    - **Read** : opacité 0.7, pas de pastille.
  - Infinite scroll via IntersectionObserver, fallback `Charger plus` sans JS.
  - **Empty state** : illustration + `Aucune notification pour le moment 🕊️`.
- **Badge navbar** : compteur isolé `useSyncExternalStore`, poll 60s + Realtime, max `99+`.

### Préférences notifications (Story 5.4) — `/parametres/notifications`

- **Schema NotifPrefs v2** : `{ byType, byParoisse, digestEmail, quietHours }`.
- **Matrice channels × types** :

| Type            | Push      | Email  | In-app   |
| --------------- | --------- | ------ | -------- |
| Annonces        | ✅ défaut | opt-in | toujours |
| Homélies        | ✅ défaut | opt-in | toujours |
| Événements      | ✅ défaut | opt-in | toujours |
| Missions        | ✅ défaut | opt-in | toujours |
| Intentions      | ✅ défaut | opt-in | toujours |
| Commentaires    | ❌ défaut | opt-in | toujours |
| Messages        | ✅ défaut | opt-in | toujours |
| Vie de paroisse | ✅ défaut | opt-in | toujours |

- **Layout** :
  - Section `Quels types ?` : tableau switches Push/Email par type (in-app toujours actif, non désactivable, mention).
  - Section `Quelles paroisses ?` : toggle par paroisse (`Toutes` par défaut, ou subset).
  - Section `Digest hebdo` : toggle on/off, mention `Envoyé chaque mercredi à 21 h`.
  - Section `Heures calmes` : range time picker `Pas de push entre 22 h et 7 h`, toggle activation, fuseau Europe/Paris.
- **Auto-save** debounce 600 ms, indicateur `Enregistré ✓`.

### Push web (Stories 5.1, 5.2)

- **Subscription** : bouton dans `/parametres/notifications` `Activer sur cet appareil` → permission browser → POST `/api/push/subscribe` (storage Payload `pushSubscription`).
- **iOS** : subscription possible uniquement en mode standalone (PWA installée), sinon prompt installation.
- **Cleanup** dead subscriptions automatique sur 410 Gone.

### Email digest hebdo (Stories 5.5, 5.9, 5.10)

- **Template React Email** `emails/digest-week.tsx`.
- **Sections** : salutation, vie paroisse, annonces, événements, homélies, missions, intentions, footer RGPD/CAN-SPAM.
- **Snapshot global** weekly + render-time filtré par paroisses suivies + UTM + HMAC unsubscribe token.
- **Cron mercredi 18h** : compose + envoi pilote (3-5 destinataires staff).
- **Validation humaine** : staff valide dans `/admin/digest` (preview, snapshot rejouable, bouton `Valider et envoyer mercredi 21h`).
- **Cron mercredi 21h** : envoi final si validé. Status `sent` ou `cancelled`.

### `/newsletter` Newsletter publique (Story 5.7)

- **Form public** (sans compte) :
  - Email (required).
  - Prénom (optionnel).
  - Paroisse principale (optionnel, select).
  - Checkbox CGU/confidentialité.
  - Bouton `M'inscrire`.
- **Double opt-in** : email Resend `newsletter-confirm` avec token HMAC 24h → page `/newsletter/confirmation-reussie`.
- **Désabonnement** :
  - Lien dans chaque email → `/newsletter/desabonnement` (bouton POST confirmation explicite).
  - RFC 8058 1-click headers pour Gmail/Yahoo/Outlook.
  - Page `/newsletter/desabonne` confirmation finale.
- **Anti-spam** : honeypot `website_url`, rate-limit IP 5/10 min, hash IP `SHA256(salt + ip)`.
- **Email lower-cased**, comparaison timing-safe.

### iOS install prompt (Story 5.6)

- Bandeau fixed bottom au-dessus navbar.
- Détection robuste iOS + standalone + IAB (Facebook/Instagram/TikTok).
- Texte : `Installe l'app sur ton écran d'accueil — pour recevoir les notifications push iOS`.
- Boutons : `Voir comment` (modal tutorial avec screenshots iOS), `Digest email` (alternative), `✕` (dismiss 14j).
- Si IAB détecté : bandeau alternatif `Ouvre dans Safari pour installer l'app`.
- Analytics Plausible.

---

## 11. Profil & Paramètres (Epic 6)

### `/parametres` Hub (Story 6.3)

- **Server Component pur** (zéro JS hors logout micro-island), LCP instantané.
- **Layout** :
  - Header `AccountCard` : avatar + nom + email + rôle + paroisse principale + bouton `Se déconnecter`.
  - **Grille de 7 cards `SettingsSectionCard`** :
    1. **Profil** → `/parametres/profil` — badge état : `Photo personnalisée ✓` / `Avatar saint sélectionné` / `Bio rédigée` / vert si complet.
    2. **Notifications** → `/parametres/notifications` — badge `Push activé` / `Désactivé`.
    3. **Apparence** → `/parametres/apparence` — badge `Thème auto · 16px · Standard`.
    4. **Calendriers** → `/parametres/calendriers` — badge `N tokens actifs`.
    5. **Confidentialité** → `/parametres/confidentialite` — badge `Paroisse · 0 bloqué`.
    6. **Compte & données** → `/parametres/compte` — badge `Compte actif`.
    7. **Vérification** → `/parametres/verification` — badge `Vérifié ✓` / `En attente` / `Demander`.
  - **Pour staff** : card additionnelle `Modération` → `/admin/moderation`.
  - **Non-connecté** : grille en `opacity-50 pointer-events-none` + carte top `Connecte-toi pour personnaliser`. Pas de fuite PII.
- **Cache** : `unstable_cache` 30 s par section, invalidation `revalidateTag` après PATCH.

### `/parametres/profil` (Story 6.1)

- **Layout** :
  - Header : avatar (UserAvatar : photo > saint > initiales).
  - Form `react-hook-form` + Zod, auto-save debounce 600 ms (`useAutoSave`).
  - **PhotoUploader** : drag & drop + fallback `<input type="file">`. Validation magic bytes, resize 512×512 WebP via sharp, preview, bouton `Choisir un avatar saint` (ouvre galerie).
  - **Nom complet** : text.
  - **Bio** (`BioEditor`) : textarea 500 chars, compteur, mention `markdown léger autorisé`. Sanitize HTML server-side.
  - **Paroisse principale** : select 5 paroisses.
  - **CustomFieldsEditor** : 8 champs custom max, clé/valeur, snake_case. Sous-section repliable.
  - **Lecture seule** : email, rôle, date d'inscription.
  - **Pour staff** : toggle `Rendre mon profil public sur /equipe` + champs publics (`jobTitle`, `categoriePastorale`, `bioPublique` 2000 chars, `dateOrdination`, `paroissesAffichagePublic`).
  - **SaveIndicator** : `idle | saving | saved | error` avec `aria-live="polite"`.
- API : `GET /api/profile/me`, `PATCH /api/profile/me` (anti-escalade `role`/`verifie`), `POST /api/profile/photo`.
- Rate limit : 30 req/60s PATCH, 5/5min photo.

### Galerie avatars saints (Story 6.2)

- **Modal full-screen mobile** depuis bouton profil.
- **Search bar** fuzzy (catalogue statique 32+ saints, recherche maison sans Fuse.js).
- **Filtres chips horizontaux** :
  - Catégories : Vierge Marie · Apôtres · Martyrs · Religieux · Prêtres/Évêques · Époux/Laïcs · Jeunes · Missionnaires · Mystiques · Patrons paroisses.
  - Genre : Toutes · Femmes · Hommes.
  - Bouton spécial `Patrons de ma paroisse` (mis en avant).
- **Grille de saints** 3 col mobile, 4-6 col desktop :
  - Image saint 256×256 WebP (2x retina), badge catégorie, nom court.
  - Tooltip au hover : nom complet + siècle + description courte.
  - Indicateur `Patron de Saint-Pierre` si match paroisse user.
- **Sélection** : tap → preview + bouton `Choisir <nom>` → PATCH `photoSaintSlug`.
- **Fallback initiales** : si pas de photo ni saint → initiales colorées déterministes (hash nom → couleur).
- **Catalogue** statique TS, 32 saints minimum, équilibre genre 14F/14H, 5 patrons paroisses.

### `/parametres/apparence` (Story 6.4)

- **Sections** :
  - **Thème** : RadioGroup `Clair | Sombre | Auto` (suit OS). Anti-flash : cookie `aura_theme` signé HMAC + script inline `<head>`.
  - **Taille du texte** : Slider 16-22 px (step 2), preview live `Aperçu : Les lectures du jour…`. Token `data-text-size` + `--text-base`.
  - **Densité** : RadioGroup `Standard | Compacte` (réduit paddings, gaps).
  - **Animations** : Toggle `Réduire les mouvements` (override `prefers-reduced-motion`).
  - **Palette liturgique** : Toggle `Suivre la couleur liturgique du moment` (Avent violet, Pâques blanc/or, etc.).
- Auto-save debounce 600 ms, indicateur `Enregistré ✓`.
- **Multi-device** : prefs DB gagnent sur cookie à connexion, cookie rafraîchi à chaque PATCH theme.

### `/parametres/calendriers` (Story 6.5)

- **Liste des tokens** :
  - Card par token : label (`Mon iCloud`, `Google calendar perso`), date création, dernière utilisation, statut.
  - Boutons : `Renouveler` (rotation), `Révoquer` (soft delete + delete 30j).
  - URL ICS copiable (`https://nimes-sud.catholique.fr/api/calendar/perso/<token>.ics`).
- **Créer un token** :
  - Modal form :
    - Label (text).
    - **Paroisses à inclure** : checkboxes 5 paroisses.
    - **Types** : checkboxes `Messes hebdomadaires | Événements ponctuels | Vie paroissiale | Calendrier liturgique | Mes inscriptions`.
  - Génération : token 24 chars base64url (192 bits entropie).
- **Instructions intégration** : accordéon par client (iCloud, Google Calendar, Outlook, Thunderbird).
- Rate limit : 10/h POST/PATCH, 5/h rotate, 60/h/token fetch.

### `/parametres/confidentialite` (Story 6.6)

- **Sections** :
  - **Visibilité de mon profil** : RadioGroup `private | paroisse | verifies | public` avec explication par option.
  - **Qui peut m'écrire ?** : RadioGroup `nobody | paroisse | verifies` (jamais `public` pour la messagerie).
  - **Affichage dans la vie de paroisse** : RadioGroup `invisible | initial | full` (ex : `Marie D.` vs `Marie Dupont`).
  - **Annuaire** : Toggle `Apparaître dans la recherche d'utilisateurs` (opt-in).
  - **Tableau bénévolat** : Toggle `Visible sur les missions`.
  - **Commentaires sur mon profil** : Toggle.
  - **Cookies** : 2 toggles `Analytics Plausible` (cookie-less, on par défaut) · `Préférences` (thème, etc.).
  - **Recherche vocale** : Toggle (affiche bouton micro dans SearchBar, story 8.10).
  - **Personnes bloquées** : liste avec bouton `Débloquer` 1-clic + AlertDialog.
- API PATCH `/api/preferences/privacy`.

### `/parametres/compte` Suppression + export RGPD (Story 6.7)

- **Section Export** :
  - Texte explicatif RGPD art. 15 & 20.
  - Bouton `Télécharger mes données (.zip)` → génère ZIP avec README + profile/preferences/notifications/audit/inscriptions/missions/intentions/reactions/blocked-users/calendar-tokens/annonces/commentaires/messages.
  - URL signée 7 jours.
  - Limite messages reçus : résumé 200 chars + initiales expéditeur.
- **Section Suppression** :
  - Texte alerte rouge `Cette action est irréversible (délai grâce 30 jours).`
  - Bouton danger `Supprimer mon compte` → AlertDialog 2 étapes (confirmer email + raison).
  - Email confirmation avec token 24h, lien `/api/account/delete/confirm?t=...`.
  - Une fois confirmé : compte marqué `pending_deletion`, hard delete J+30 via cron.
  - Possibilité d'annuler dans la fenêtre 30 j (bouton `Annuler la suppression`).
- **Anonymisation post-suppression** :
  - Nom → `Utilisateur supprimé`, email → `deleted-...@deleted.local`, photo/bio/prefs effacées.
  - Annonces/commentaires anonymisés (auteur lié).
  - Réactions conservées (count). Inscriptions futures annulées. Tokens calendrier supprimés. Médias Storage supprimés. Supabase Auth deleteUser.

### `/parametres/verification` (Story 6.9)

- **État utilisateur non-vérifié** :
  - Hero explicatif `Vérification = accès aux interactions (commentaires, messagerie, inscriptions).`
  - Form de demande :
    - Paroisse fréquentée (select required).
    - Nom complet (text required, 80 chars).
    - Comment on me connaît (textarea optionnelle, 300 chars).
    - Bouton `Envoyer ma demande`.
  - **Cooldown DB** : 1 refus = 48h, 2 refus consécutifs = 14j, 5 refus cumulés = blocage permanent.
  - Rate limit KV : 2 demandes / 24h.
- **État `en_attente`** : carte info `Demande envoyée le <date>. En attente d'examen.` + bouton `Retirer ma demande`.
- **État `en_traitement`** : `Un modérateur examine ta demande.`
- **État `accepte`** : carte verte `Bienvenue ! Tu peux maintenant participer pleinement.`
- **État `refuse`** : carte rouge `Demande refusée. Motif : <motif>.` + texte cooldown + bouton `Réessayer dans Xj` (disabled si cooldown actif).
- Email Resend automatique sur chaque transition.

### QR Code inauguration (Story 6.10)

- **Côté admin** `/admin/qr-codes` :
  - Liste QR existants : label, paroisse, fenêtre, `used/maxUses`, statut révoqué.
  - Form création : label, paroisse, événement lié, validFrom/validUntil, maxUses, requiresEmailVerification, autoFollowParoisse, welcomeMessage, patronSaintSlug.
  - Bouton `Afficher QR` → modal grand QR scannable + bouton download PNG.
  - Bouton `Révoquer` immédiat (`revoked: true` + revokedReason).
- **Côté paroissien (scan)** :
  - Landing `/qr/[code]` : page accueil avec saint patron (avatar + nom) + welcomeMessage du prêtre.
  - Si connecté + non-vérifié → vérification automatique fast-track 5s.
  - Si non-connecté → `Connecte-toi pour rejoindre <paroisse>` → après auth, retour landing → fast-track.
  - Audit : `QrCodeUsages` (qrCode, user, ip anonymisée /24, userAgent tronqué, verificationGranted).
- **Anti-fraud** : 1 usage par user max, rate limit IP, expiry strict, révocation immédiate possible.

---

## 12. Modération & Vérification (Epic 6)

### `/admin/moderation` Dashboard (Story 6.8)

- **Custom view Payload**, accès `super-admin | pretre | moderateur`.
- **Layout** : `<ModerationShell>` avec tabs URL + compteurs SWR (polling 60s).
- **Tabs** :
  1. **Signalements** (`moderation-tickets`) : table avec filtres status/type/paroisse, actions `Prendre en charge | Résoudre | Rejeter`.
  2. **Commentaires flaggés** (`annonce_commentaires`, Supabase) : liste avec auteur, contenu, raison flag, boutons `Approuver | Supprimer`.
  3. **Comptes à vérifier** : table utilisateurs avec demandes actives, boutons rapides `Accepter | Refuser` (drawer pour motif).
  4. **Contenus signalés** (Annonces / Missions) : actions `Cacher | Supprimer`.
  5. **Audit** : `audit-logs` table + filtres + export CSV.
- **State machine ticket** : `en_attente → en_traitement → resolu | rejete`.
- **Warnings/suspensions** :
  - Bouton `Avertir <user>` : modal motif → email + warning count++.
  - 3 warnings → suspension 24h auto.
  - Suspension manuelle : drawer durée + motif → email.
  - Lift : super-admin only via `POST /api/moderation/lift-suspension`.
- **Future v2** : keyboard shortcuts (J/K nav, Enter open, R résoudre, X rejeter, Esc fermer, ? help).

### Workflow vérification — Modérateur

- Tab `Comptes à vérifier` dashboard modération.
- Liste demandes `en_attente` triées par `createdAt ASC`.
- Card par demande : avatar + nom + paroisseFrequentee + commentOnMeConnait + date + bouton `Prendre en charge` → `en_traitement` (anti-collision).
- Drawer décision : preview profil complet user + champs note modérateur (privé) + boutons :
  - `Accepter` : `user.verifie = true` + audit + email + notif user.
  - `Refuser` : textarea motif (required, 500 chars) + email + notif user.
- Anti-self-verify : impossible de traiter sa propre demande.

---

## 13. Démarches, Équipe, Dons (Epic 7 & 8)

### `/demarches` Hub démarches catholiques (Story 7.7)

- **Server Component statique**, `revalidate: 86400`. Catalogue TS const (8 entrées).
- **Layout** :
  - Hero : titre `Démarches catholiques` + sous-titre `Baptême, mariage, obsèques, première fois… Tout commence ici.`
  - **Sélecteur paroisse mini** : `<select>` discret `Pour quelle paroisse ?` (query param `?paroisse=`).
  - **OrientationQuickPicker** (Client) : radio groups `Tu cherches…` (sacrement | accueil | situation particulière) → scroll/focus vers le groupe correspondant.
  - **GroupSections** (3 groupes) :
    - `Sacrements` (Baptême, Première communion, Confirmation, Mariage, Confession).
    - `Accueil` (Première fois en paroisse, Premières messes catholiques).
    - `Situations particulières` (Obsèques).
  - **DemarcheCard** par démarche :
    - Icône SVG inline (`water`, `bread`, `cross`, `rings`, `candle`, `door`, `flame`, `dove`).
    - Titre + sousTitre (2 lignes).
    - Chips audience.
    - Badge **URGENT rouge** pour obsèques.
    - Délai typique + offrande libre (jamais de prix chiffré).
    - Lien `/demarches/<slug>` (avec `?paroisse=` si applicable).
  - **NotSureBlock** : `Tu ne trouves pas ?` → CTA contact prêtre paroisse.
- **JSON-LD** : BreadcrumbList + ItemList + FAQPage (50 entrées max).
- **Ton** : tutoiement, jamais "tu dois", préférer "tu peux", explicite jargon (réconciliation = confession).

### `/demarches/[slug]` Détail (Story 7.8)

- **Sections ordonnées** (16) :
  1. Breadcrumb.
  2. Hero : icône 48px + h1 + sousTitre, couleur de fond mappée à l'icône (eau bleu-blanc, pain blanc-doré, croix violet doux, anneaux rose pâle, bougie rouge doux, porte vert doux, flamme orange doux).
  3. **Encart urgence** (obsèques) : sticky mobile, `role="alert"`, **bouton rouge 06 08 93 81 07** tap-to-call.
  4. Sélecteur paroisse mini.
  5. Résumé.
  6. Audience (chips).
  7. Délai typique + Coût indicatif (offrande libre).
  8. **DemarcheTimeline** : `<ol>` vertical numéroté 3-5 étapes.
  9. Prérequis (`<ul>` check).
  10. Documents à préparer (`<ul>` icône doc).
  11. **DemarcheCta** (4 variants selon `quiContacter`) :
      - `pretre` : Mailto paroisse + Tél paroisse.
      - `eap` : Mailto équipe pastorale.
      - `permanence` : Tél permanence + Mailto secondaire.
      - `urgence-obseques` : Bouton rouge 06 08 93 81 07 + option paroisse.
  12. **FAQ accordion** (custom Radix-like, clavier ok).
  13. Liens complémentaires.
  14. Démarches connexes (2-3 cards).
  15. Footer.
- **Privacy** : jamais email individuel prêtre, toujours email générique paroisse.

### `/equipe` Trombinoscope (Story 7.10)

- **Server Component**, `revalidate: 1800`.
- **Layout** :
  - Hero compact.
  - **EquipeFilterBar** sticky (Client, respecte `safe-area-inset-top`) :
    - Chips paroisses (5 + `Toutes`).
    - Chips catégories : `Prêtres | Diacres | Religieux | EAP | Laïcs | Tous`.
  - **Vue par défaut** (filtre `toutes` + `tous`) : groupage par paroisse (`EquipeGroupSection`).
    - Section par paroisse + section `Au service de l'ensemble pastoral` (transverses).
    - Une personne liée à plusieurs paroisses apparaît dans chacune.
  - **Vue filtrée** : grille flat (`EquipeGrid` 2/3/4-5 cols) triée `ordreAffichage ASC, nom ASC`.
  - **EquipeCard** : avatar (UserAvatar : photo > saint > initiales), nom Playfair, `jobTitle`, chip paroisse(s).
  - **Empty state** : illustration + bouton `Réinitialiser les filtres`.
- Schema.org `ItemList` + `BreadcrumbList`.
- Filtres URL bookmarkables `?paroisse=&categorie=`.

### `/equipe/[slug]` Profil public (Story 7.9)

- **Anti-IDOR** : `publicProfile: true` required, archived/suspended → 404.
- **Layout** :
  - Hero : avatar (UserAvatar plus grand) + nom + jobTitle + chips paroisse(s) + dateOrdination si présent.
  - Bio publique (`bioPublique`, textarea sanitisée).
  - Champs publics whitelistés : `competences | disponibilites | instagram | mission_eap | fonction_eap | site_personnel`.
  - **Contact CTAs** (jamais email perso) :
    - Prêtre : `Joindre <prénom> via sa paroisse` → mailto paroisse.
    - EAP/Diacre : `Écrire à l'équipe pastorale` → mailto paroisse subject pré-rempli.
  - Liens : retour `/equipe`, autres membres même paroisse.
- SEO : `Person` Schema.org, OG image avatar, `noindex` si `publicProfile=false` (404 toujours).

### `/dons` Page dons (Story 8.5)

- **Server Component statique**. Catalogue TS const (6 canaux + whitelist URL).
- **Layout** :
  - Hero : titre `Faire un don` + sous-titre sobre `Soutiens la vie de l'Église à Nîmes Sud-Ouest.`
  - **Section canaux** : grille 1/2 col responsive de `DonationCard` :
    - **Denier de l'Église** (66 % déductible) → `donnons-gard-catholique.fr`.
    - **Quête en ligne** → `donnons-gard-catholique.fr`.
    - **Mission paroissiale** (66 %\* déductible) → `nimes-catholique.fr`.
    - **Urgence caritative** (66 %\*) → `nimes-catholique.fr`.
    - **Soutien aux prêtres** → `eglise.catholique.fr`.
    - **Legs et donations** (66 %) → `nimes-catholique.fr`.
  - Card : icône, titre, description courte, badge déductibilité (vert si oui), bouton externe `Faire un don` (rel="noopener noreferrer").
  - **Section missions pull** (Story 8.6) : missions paroissiales en cours, redirection vers `donnons-gard-catholique.fr` campaign.
  - **FAQ** : 3-5 questions (déductibilité, sécurité paiement, qui contacter).
- **Zéro dark pattern** : pas de countdown, pas de popup exit, pas de "Donnez maintenant !".
- **Zéro tracking individuel** (Plausible cookie-less events `Dons Page Viewed`, `Dons Channel Clicked`).

---

## 14. Recherche, Feuille paroissiale, Veille obsèques, Légal (Epic 8 & 9)

### SearchBar globale (Story 8.9)

- **Layout** rendu dans `layout.tsx` :
  - **Desktop md+** : input inline combobox max-w-400px, focus → étend + dropdown `SearchHints`. Hint `/` raccourci.
  - **Mobile <md** : bouton icône loupe → ouvre `SearchSheet` slide-up plein écran (focus trap + Esc).
- **SearchHints** : listbox max 5 suggestions, nav clavier flèches, `Entrée` sélectionne ou route vers `/recherche?q=`.
- **Raccourcis** : `/` focus, `Cmd+K` / `Ctrl+K` ouvre, `Esc` ferme, flèches navigate, `Entrée` valide.
- **Voice search** (Story 8.10) : bouton micro à droite de l'input (si support + toggle ON dans confidentialité).
  - États : idle (Mic outline) / listening (Mic filled pulse) / processing (Loader2 spin) / error (MicOff).
  - Web Speech API native (Chrome → Google Cloud, Safari → on-device).
  - Aucune donnée audio sur nos serveurs.
  - Auto-stop 8s no-speech, max 30s.

### `/recherche` Résultats (Story 8.9)

- **Layout** :
  - Header : input recherche (préselected) + bouton micro + tag `Provider: Meilisearch` ou banner `degraded` si fallback.
  - **SearchFilters** sticky desktop / compact mobile :
    - Type : `Tout | Annonces | Homélies | Événements | Groupes`.
    - Paroisse (chips).
    - Date (segment `Toujours | Cette année | 3 derniers mois`).
  - **SearchResultCard** par hit :
    - Titre highlighted (split `<em>...</em>` rendu React natif, anti-XSS).
    - Type badge.
    - Paroisse pastille.
    - Extrait highlighted 2 lignes.
    - Date.
    - Lien vers ressource.
  - **Empty state** : `Aucun résultat pour "<query>". Essaie d'autres mots-clés.`
  - Sync URL `?q=&type=&paroisse=&date=` via `router.replace` (pas push).
  - **Dégradation gracieuse** : `<noscript>` form GET vers `/recherche`.

### Feuille paroissiale PDF (Stories 8.1, 8.2, 8.3)

- **Artefact PDF dérivé** auto-généré par paroisse, par semaine ISO.
- **DA** : N&B moderne (`#000000`, `#1a1a1a`, `#4a4a4a`, `#9a9a9a`, `#f5f5f5`), EB Garamond titres + Inter corps, A4 portrait 2 colonnes.
- **Sections** : header (logo + paroisse + semaine ISO), liturgical strip (couleur + saint), horaires, confessions, lectures, annonces, événements, vie paroisse, intentions, footer.
- **Régénération** : hooks `afterChange` debounce 45s + cron fallback lundi 6h + quotidien 3h. Lock par `slug+week`. Dédup `contentHash`.
- **Storage** : Supabase Storage `feuilles/<slug>/<YYYY-Www>.pdf`, public read.
- **Endpoint** `/api/feuille/[paroisse]?week=YYYY-Www&download=1` :
  - Edge runtime, proxy Supabase Storage.
  - ETag + 304 conditionnel.
  - `Cache-Control: public, max-age=300, s-maxage=600`.
  - Purge Cloudflare auto sur régen.
- **UI utilisateur** :
  - Bouton `Feuille de la semaine` sur `/paroisses/[slug]` + footer.
  - Modal preview PDF (object embed) + bouton `Télécharger`.
  - Semaine précédente / suivante navigation.

### `/veille-obseques` (Story 9.9)

- **Page dédiée**, accessible depuis footer + depuis démarche obsèques.
- **Layout** :
  - Hero rouge doux : titre h1 `En cas de décès — Veille obsèques 24/7`.
  - **Bouton XXL rouge** tap-to-call `06 08 93 81 07` (44×44 min mobile, large desktop).
  - Texte explicatif court, sans jargon.
  - Section pratique : démarches immédiates (déclarer, contacter pompes funèbres), accompagnement paroisse, obsèques religieuses.
  - Lien vers `/demarches/obseques` pour le détail.
- **Footer global** : bandeau discret `Veille obsèques 24/7 : 06 08 93 81 07` lien vers page.

### Pages légales (Story 9.7) — `/mentions-legales`, `/cgu`, `/politique-de-confidentialite`

- **Server Components statiques**, contenu Lexical depuis `LegalTexts` global Payload.
- **Layout** :
  - Header simple : titre + date dernière mise à jour + version.
  - Sommaire ancré (anchors → sections).
  - Corps long-form, max-w-prose, ton clair, RGPD-compliant.
  - Footer : `Tu peux exercer tes droits depuis /parametres/compte`.
- Acceptation CGU/conf obligatoire via onboarding bump de version.

### Footer global

- Layout simple :
  - Liens : Accueil · Démarches · Équipe · Dons · Veille obsèques · Newsletter.
  - Liens légaux : Mentions · CGU · Confidentialité.
  - Liens externes : `nimes-catholique.fr` (diocèse) · `eglise.catholique.fr`.
  - Crédits + version + copyright.
  - Logo diocèse + 5 logos paroisses.

---

## 15. Design System Notes

### Palette de couleurs (Aura - Curation Flow)

| Token                     | Hex       | Usage                               |
| ------------------------- | --------- | ----------------------------------- |
| `--color-primary`         | `#7A9E7E` | Accent principal, CTAs, focus rings |
| `--color-secondary`       | `#4A634D` | Accent secondaire, headings dark    |
| `--color-tertiary`        | `#79A9A0` | Accent ponctuel                     |
| `--color-neutral`         | `#E1E5DF` | Surface claire, text primary dark   |
| `--color-background-dark` | `#181C19` | Background dark mode                |
| `--color-text-secondary`  | `#2C3B31` | Text on neutral                     |
| `--color-border`          | `#7A9E7E` | Bordures cards et controls          |
| `--color-accent`          | `#7A9E7E` | Same as primary                     |

### Couleurs paroisses (en plus de la palette Aura)

Chaque paroisse a une couleur (`paroisse.couleur`) injectée via inline style (jamais hardcoded Tailwind) pour pastilles et accents :

- Bethléem, NDE, Caissargues, St-Pierre, St-Césaire — couleurs définies dans la collection `Paroisses` (admin), modifiables sans déploiement.

### Palette liturgique (annuelle, optionnelle)

| Saison             | `--color-primary` override | Période                       |
| ------------------ | -------------------------- | ----------------------------- |
| Avent              | Violet                     | 4 dimanches avant Noël        |
| Noël               | Blanc + or                 | 24 déc → Baptême du Seigneur  |
| Carême             | Violet                     | Mercredi des Cendres → Pâques |
| Triduum            | Rouge / Noir               | Vendredi saint, Samedi saint  |
| Pâques             | Blanc + or                 | 50 jours                      |
| Pentecôte          | Rouge                      | Jour                          |
| Temps ordinaire    | Vert                       | Le reste                      |
| Solennités martyrs | Rouge                      | Variables                     |
| Marie              | Bleu                       | Solennités mariales           |

Token CSS appliqué via `[data-liturgical-season='...']` sur `<html>` SSR.

### Couleurs liturgiques quotidiennes (badge AELF)

| Couleur AELF | Tailwind class light                              | Dark mode                                 |
| ------------ | ------------------------------------------------- | ----------------------------------------- |
| `vert`       | `bg-green-100 border-green-300 text-green-800`    | `dark:bg-green-950 dark:text-green-300`   |
| `blanc`      | `bg-zinc-50 border-zinc-200 text-zinc-800`        | `dark:bg-zinc-900 dark:text-zinc-200`     |
| `rouge`      | `bg-red-100 border-red-300 text-red-800`          | `dark:bg-red-950 dark:text-red-300`       |
| `violet`     | `bg-purple-100 border-purple-300 text-purple-800` | `dark:bg-purple-950 dark:text-purple-300` |
| `rose`       | `bg-pink-100 border-pink-300 text-pink-800`       | `dark:bg-pink-950 dark:text-pink-300`     |
| `noir`       | `bg-zinc-900 border-zinc-700 text-zinc-100`       | identique                                 |

### Typographie

- **Display / titres** : `Playfair Display`, weight 400/700, letter-spacing `-0.025em`.
  - `headline-lg` : 36px / 45px (mobile : 28px / 36px).
  - `h1` : 32-36px.
  - `h2` : 24-28px.
  - `h3` : 20-22px.
- **Corps / UI** : `Geist`, weight 300/400/500/600.
  - `body-md` : 14px / 22.75px (UI dense).
  - `body-base` : 16px / 26px (corps de lecture).
  - `body-lg` : 18px / 28px (lectures du jour AELF, immersif).
- Polices chargées via `next/font` (subset latin, swap, zero CLS).
- Texte ajustable 16-22px via `data-text-size` (`/parametres/apparence`).

### Spacing & layout

- **Base unit** : 4 px.
- **Scale** : 1, 2, 4, 8, 16, 24, 32, 40 px.
- **Section padding** : 24, 32 px.
- **Card padding** : 16, 32 px.
- **Gaps** : 8, 12, 16, 24 px.
- **Container max-width** : 1280 px desktop, fluide mobile.
- **Max-w-prose** : 65ch pour lectures longues (AELF, homélies, légal).

### Élévation

- **Surfaces élevées** : `bg-surface` + `border 1px primary` + `shadow-sm` (`0 1px 2px rgba(0,0,0,0.05)`).
- **Gradient border shell** (carte premium) : wrapper 1px gradient `linear-gradient(to right bottom, rgba(255,255,255,0.1), rgba(0,0,0,0))` + radius 2px, contenu inset radius légèrement smaller.
- **Pas d'ombres lourdes**. Pas de glassmorphism hors navbar.

### Shapes & radius

- **Base radius** : 2 px (controls, badges, chips).
- **Card radius** : 8-12 px.
- **Hero / grand panel** : 16 px.
- **Pill / avatar** : pleine `rounded-full`.

### Iconographie

- **Set primaire** : Solar (linéaire 24 px).
- **Fallback** : Lucide React (utilisé partout actuellement).
- **Tailles** : 16 (inline), 20 (compact), 24 (standard), 32 (hero), 48 (sections clés).
- **Couleur** : héritée du contexte (currentColor).

### Motion

- **Niveau** : modéré.
- **Durées** : 150 ms (micro), 300 ms (transitions), 600 ms (lourd, rare).
- **Easings** : `ease`, `cubic-bezier(0.4, 0, 0.2, 1)`.
- **Patterns** : opacity, color, transform doux (scale 1.05 max), stroke.
- **`prefers-reduced-motion`** : tout désactivé sauf opacity (springs settle instant, pulses → opacity statique).

### Breakpoints (Tailwind 4)

| Token | Width   | Usage                            |
| ----- | ------- | -------------------------------- |
| `sm`  | 640 px  | Phablette                        |
| `md`  | 768 px  | Tablette portrait                |
| `lg`  | 1024 px | Tablette paysage / petit desktop |
| `xl`  | 1280 px | Desktop standard                 |
| `2xl` | 1536 px | Grand desktop                    |

Mobile-first : pas de classe sans préfixe = mobile, `md:` et au-dessus = tablette+.

### Composants shadcn/ui réutilisés / customisés

- `Button` (variants: default, secondary, ghost, destructive, link), tailles sm/md/lg.
- `Card` (with header, content, footer).
- `Dialog`, `AlertDialog`, `Sheet` (mobile slide-up).
- `Tabs`, `ToggleGroup`.
- `Select`, `Combobox`, `Command` (search).
- `Form` + `react-hook-form` + `zod`.
- `Toast` (sonner).
- `Skeleton`.
- `Avatar`, `Badge`, `Chip`.
- `Accordion` (Radix).
- `Slider`, `Switch`, `RadioGroup`, `Checkbox`.

### Composants custom récurrents

- `NavbarShell` (Liquid Glass).
- `ParishSelector` + `ParishPill`.
- `UserAvatar` (photo > saint > initiales).
- `SaintAvatar` + galerie.
- `SiteFooter`.
- `OfflineBanner`, `UpdateBanner`, `iOSInstallPrompt`.
- `SearchBar`, `SearchSheet`, `SearchHints`, `SearchResultCard`, `VoiceSearchButton`.
- `AnnonceCard`, `HomelieCard`, `EvenementCard`, `MissionCard`, `GroupeCard`, `DemarcheCard`, `EquipeCard`, `DonationCard`.
- `ReactionsSection`, `CommentsSection`.
- `NextMassCountdown`, `CouleurLiturgiqueBadge`, `TodayLiturgicalStrip`.
- `EventInscriptionPanel`, `MissionCta`, `DemarcheCta`.
- `SettingsSectionCard`, `SettingsShell`, `AccountCard`, `StateBadge`, `SaveIndicator`.
- `CustomAudioPlayer` (homélies).
- `IntentionForm`, `IntentionsFeed`.
- `CalendrierAgendaView`, `CalendrierMoisView`, `EvenementAgendaItem`.
- `LexicalRenderer` (Lexical JSON → React natif, anti-XSS).
- `StaticMapOSM`.
- `NotificationCountStore` + `NotificationBadge` (isolés).

### Contraintes A11y AAA

- **Contraste** ≥ 7:1 texte normal, ≥ 4.5:1 large texte (≥ 18.66px ou ≥ 14.4px bold). Tests `axe-core` + `Pa11y` CI.
- **Focus** : outline 2px primary, offset 2px. `:focus-visible` substitut systématique si `outline: none`.
- **Touch targets** : 44×44 px min (WCAG 2.5.5).
- **ARIA** : labels sur tous boutons iconiques, `aria-live` toasts (polite / assertive selon criticité), `role` + `aria-selected` sur tabs.
- **Navigation clavier** : tab order logique, Esc ferme modals + restaure focus, flèches dans tablists/listbox.
- **`prefers-reduced-motion`** respecté partout.
- **Lecteur d'écran** : transcripts VoiceOver/TalkBack manuels archivés.
- **Formulaires** : `<label>` associé partout, `aria-describedby` erreurs + helpers, `aria-invalid` sur erreurs.
- **Images** : `alt` descriptif obligatoire (ou `alt=""` décoratif explicite).
- **Hiérarchie h1-h6** : un seul h1 par page, pas de saut de niveau.
- **Dark mode** : contrastes vérifiés en `data-theme='dark'`.

### États standardisés

Chaque écran doit définir explicitement :

| État                     | Comportement                                                                                      |
| ------------------------ | ------------------------------------------------------------------------------------------------- |
| **Idle**                 | Rendu nominal.                                                                                    |
| **Loading**              | Skeleton aux dimensions exactes des items réels. Jamais de spinner brut (sauf processing button). |
| **Empty**                | Illustration douce + message empathique + CTA si pertinent.                                       |
| **Error**                | Toast rouge (transient) ou card erreur inline avec bouton `Réessayer`.                            |
| **Success**              | Toast vert (transient) `aria-live="polite"`.                                                      |
| **Offline**              | Banner haut + données cached SW si dispo.                                                         |
| **Disabled / suspended** | Banner explicatif + opacité réduite.                                                              |
| **Anonyme**              | CTA contextuel `Connecte-toi` ou `Vérifie ton compte`.                                            |

### Performance budgets

| Métrique                                     | Cible          |
| -------------------------------------------- | -------------- |
| Lighthouse mobile (perf/a11y/best-pract/SEO) | 90+ tous       |
| LCP mobile                                   | < 2.5 s        |
| INP                                          | < 200 ms       |
| CLS                                          | < 0.1          |
| Bundle navbar (split chunk)                  | < 30 KB gzip   |
| Navbar frame time (Adreno 308)               | < 16 ms        |
| Navbar init post-hydration                   | < 200 ms       |
| Bundle delta par feature                     | < 5-10 KB gzip |

### Analytics (Plausible cookie-less)

Événements clés à tracker (non-PII) : pages vues, `Dons Channel Clicked`, `Voice Search Triggered`, `iOS Install Prompt Shown`, `Privacy Updated`, `User Blocked` (anonyme), `Digest Opt-in`.

---

## Annexes

### Référence stories

110 stories au total réparties en 9 epics. Chaque story est self-contained dans `_bmad-output/implementation-artifacts/<epic>-<story>-<slug>.md` et contient AC, tasks, dev notes, tests.

### Référence ADRs clés

- ADR-001 → ADR-050 dans `docs/decisions/` et `docs/architecture/adr-*.md`. Notables :
  - ADR-005 : structure nested NotifPrefs v2.
  - ADR-008 : digest snapshot render-time.
  - ADR-012 : catalogue saints statique TS.
  - ADR-013 : recherche fuzzy maison.
  - ADR-016 : Hub paramètres /parametres redéfini.
  - ADR-034 : `db.push: false`.
  - ADR-036 : démarches catalogue TS.
  - ADR-049 : voice search Web Speech API.
  - ADR-050 : WCAG AAA target + AA fallback.

### Ton & écriture

- Tutoiement assumé partout.
- Ton sobre, accueillant, jamais commercial.
- Pas de "tu dois", "il faut" → "tu peux", "il est possible de".
- Inclusivité accueil (jargon expliqué : confession = réconciliation).
- Pas de prix chiffrés pour les sacrements (toujours `offrande libre`).
- Jamais d'email perso de prêtre exposé (toujours email générique paroisse).
- Validation éditoriale par prêtre EAP avant launch (story 9.x).

---

**Fin du document** — destiné à l'agent design pour produire les maquettes complètes (mobile-first, dark mode, états, micro-interactions, design system tokens).
