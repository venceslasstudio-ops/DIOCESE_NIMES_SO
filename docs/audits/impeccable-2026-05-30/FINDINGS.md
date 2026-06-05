# Audit impeccable — 2026-05-30

**Périmètre** : 27 routes frontend public (hors /admin, /contributeur, /messagerie). Direction art : **Lumineux/Prie en chemin** (sage + ochre warm + Playfair Display + Geist).

**Sources** : 27 screenshots baseline à `baseline/`, détecteur déterministe à `detect-findings.json`, lecture source code, PRODUCT.md + DESIGN.md.

---

## A. Issues transverses (touchent 100% des pages publiques)

Ces 5 issues affectent toutes les routes. Les corriger une fois = lift visuel immédiat sur tout le frontend, **avant** la moindre itération route-par-route.

### A1. **🔴 BUG · Avatar "N" superposé en bas-gauche sur toutes les pages**

Sur chacun des 27 screenshots, un cercle noir contenant "N" s'incruste en bas-gauche, juste sous l'icône "Accueil" de la navbar, et masque partiellement le label "Accueil". Y compris sur `/connexion` (où il n'y a pas de navbar). C'est un composant orphelin — soit un widget dev (`/dev` login indicator?), soit un menu profil mal positionné. **Bloquant** : casse la lisibilité de la nav sur 100% des écrans.

- _Cause probable_ : voir [components/dev/](components/dev/) ou [middleware.ts](middleware.ts:1) (dev login indicator)
- _Fix_ : conditionner sur `process.env.NODE_ENV !== 'development'` OU le déplacer hors de la zone tactile de la nav.

### A2. **🔴 Bottom nav · labels tronqués / qui se chevauchent**

"Notifications" et "Paramètres" se télescopent (visible sur 100% des pages). En largeur mobile 390px, 5 labels de 7-13 caractères se battent pour l'espace.

- _Fix_: raccourcir les labels (`Notifs`, `Profil`), réduire la font à 10px, OU adopter le pattern du mock direction 2 (label sous l'icône avec `width: 56px` fixe).

### A3. **🟠 Pill scroller paroisses · chevauchement avec le titre**

"Notre-Dame des Enfants" déborde à droite, indique qu'on peut scroller mais l'indication visuelle (gradient fade) est absente. Le séparateur sous les pills est aussi très net (1px solid) → coupe la respiration entre nav et contenu.

- _Fix_ : padding-right qui laisse voir un demi-pill (déjà standard mais à vérifier), ajouter un fade `mask-image` sur le bord droit, alléger le séparateur en `border-color: var(--c-divider)`.

### A4. **🟠 Eyebrows multiples par écran** (anti-pattern impeccable)

La règle : 1 eyebrow max par écran. Réalité :

- **Accueil** : "AUJOURD'HUI", "VIE DE LA PAROISSE", "EXPLORER" + "BOUGIE", "FÊTE" sur les cards (5 eyebrows)
- **Communauté/Démarches** : "SACREMENTS", "ACCUEIL", "SITUATIONS PARTICULIÈRES" + "TOUS ÂGES", "ADOS, ADULTES"…
- **Bénévolat** : "URGENT", "NETTOYAGE" sur CHAQUE card (2 eyebrows × N cards)
- **Calendrier** : "MER.. 10 JUIN", "DIM.. 14 JUIN" (les dates en eyebrow tracked tout caps, déjà ok mais lecture pénible)
- **Équipe** : "CURÉ DOYEN", "PRÊTRES", "DIACRES", "EAP", "LAÏCS ENGAGÉS" (5 sections, 5 eyebrows)
- _Fix global_ : reformuler chaque section en titre Playfair lower-case (`Sacrements`, `Démarches d'accueil`), réserver l'eyebrow pour 1 contexte par page (typiquement le breadcrumb implicite "ENSEMBLE PAROISSIAL" en tête).

### A5. **🟠 Grilles de cards identiques** (anti-pattern impeccable)

La page **Communauté** = 2×2 cards icône+titre+sous-titre. La page **Démarches** = 7 cards verticales icône+titre+description+badge. La page **Dons** = 2×3 cards icône+titre+badge%+description+CTA. **Équipe** = 5 sections de cards avec avatar coloré. **Bénévolat** = 6+ cards icône+titre+badge×2+CTA.

Tout cela = même grammaire. La distillation à apporter : _varier l'IA pour faire vivre chaque section différemment_. Par exemple sur Démarches : la première card "Baptême" en hero éditorial XL, les suivantes en liste plus dense.

---

## B. Anti-patterns détectés (detect.mjs)

14 warnings retournés. Filtrés sur les fichiers du **frontend public uniquement** :

| Sévérité | Type                | Fichier                                                                                       | Action                                                                                                                       |
| -------- | ------------------- | --------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| 🟠       | side-tab            | [components/annonces/lexical-content.tsx:119](components/annonces/lexical-content.tsx#L119)   | `borderLeft: 3px solid` sur les blockquotes Lexical → remplacer par `border-left: 1px` + padding, ou box gauche en tinted bg |
| 🟠       | side-tab            | [components/dons/donation-channel-card.tsx:37](components/dons/donation-channel-card.tsx#L37) | `border-l-4` Tailwind sur la card don → enlever, utiliser tinted bg ou full border                                           |
| 🟠       | side-tab            | calendrier (visuellement)                                                                     | barre verticale 3px à gauche de chaque événement → fix via le composant qui rend `EventItem`                                 |
| 🟠       | em-dash overuse     | [app/(frontend)/layout.tsx](<app/(frontend)/layout.tsx>)                                      | 12 em-dashes dans le body copy → audit du Footer ("Paroisses Nîmes Sud-Ouest — Diocèse de Nîmes" et autres)                  |
| 🟠       | em-dash overuse     | [app/(frontend)/cloud-tokens.css](<app/(frontend)/cloud-tokens.css>)                          | 120 em-dashes (probablement des commentaires CSS, à confirmer)                                                               |
| 🟡       | flat-type-hierarchy | [app/(frontend)/cloud-tokens.css:127](<app/(frontend)/cloud-tokens.css#L127>)                 | Sizes 10.5px / 12px / 14px → ratio 1.3:1, trop proche. Forcer ≥1.25 entre étapes.                                            |
| 🟡       | overused-font       | Geist                                                                                         | Connu et assumé (CLAUDE.md). À noter dans DESIGN.md.                                                                         |

Le reste des findings concerne `/contributeur` (hors périmètre) et le générateur PDF (hors UI).

---

## C. Per-route audit (priorisé par impact)

Scoring : **Impact** = visibilité user × fréquence d'usage (P0=critique / P1=fort / P2=important / P3=peripheral). **Effort** = S(<2h) / M(2-6h) / L(6h+).

### 🟥 P0 · Pages signatures (à itérer en premier)

| Route           | Impact | Effort | Issues principales                                                                                                                                                                                                                                                                                                                          |
| --------------- | ------ | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **/** (accueil) | P0     | L      | Hero card faible (bg neutre, pas le deep-sage gradient direction 2), 5 eyebrows, section "EXPLORER" redondante avec nav, "Connecte-toi" strip intrusif sur le hero, "Urgence obsèques" banner peu lisible (yellow on yellow), "Vie de paroisse" mélange réactions sociales et événements sacrés. La page la plus visible et la moins polie. |
| **/prier**      | P0     | M      | Saint du jour "Données indisponibles" en empty state laid (avatar pêche vide), Lectures du jour = boîte blanche vide (data not loaded). Le titre `Temps Ordinaire` est superbe mais la suite déçoit. Empty/loading states à refaire absolument.                                                                                             |
| **/communaute** | P0     | M      | Grille 2×2 identique (calendrier/groupes/bénévolat/annonces) + bandeau Messagerie en bas → 5 surfaces identiques. Manque hiérarchie. Titre + accroche solides, à conserver.                                                                                                                                                                 |
| **/connexion**  | P0     | S      | Quasi-parfaite (Playfair italic centré, logo oiseau, ligne de boutons). Seules retouches : oiseau orange/vert flashy vs sage system (color tension), checkbox dev panel trop visible en prod-like.                                                                                                                                          |

### 🟧 P1 · Pages de feed / liste (volume d'usage élevé)

| Route                      | Impact | Effort | Issues                                                                                                                                                                                                   |
| -------------------------- | ------ | ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **/annonces**              | P1     | M      | Feed correct mais H1 "Annonces" trop petit, dégradé tonal entre cards inexistant, réactions sociales `♡ 💬 ↗` génériques.                                                                                |
| **/communaute/annonces**   | P1     | S      | Empty state OK (mailbox emoji) mais générique. Titre "Petites annonces" + sous-titre "Entre paroissiens" : top. CTA "Publier" absent (manque pour conversion).                                           |
| **/communaute/calendrier** | P1     | M      | Side-tab vertical (anti-pattern), toggle Agenda/Mois OK, dates en eyebrow `MER.. 10 JUIN` (les `..` sont un bug d'abréviation).                                                                          |
| **/communaute/benevolat**  | P1     | M      | Cards dupliquées (3× même mission "Nettoyage église"), double badge `URGENT` + `NETTOYAGE` par card, CTA "SE CONNECTER POUR S'ENGAGER" trop long.                                                        |
| **/communaute/groupes**    | P1     | S      | Card avec banneau gris vide + label "CHORALE" centré au milieu = placeholder qui n'a jamais reçu son image. Le pattern card-image-vide-avec-label est triste visuellement.                               |
| **/prier/homelies**        | P1     | S      | Liste propre (dates capitales, titres Playfair, parish meta). Manque hiérarchie entre items (tous le même poids).                                                                                        |
| **/prier/intentions**      | P1     | S      | Form propre, "Confier cette intention" très bien. "Demandez, on vous donnera…" — verset cite avec em-dashes (4 em-dashes dans la citation : `«Demandez — on vous donnera ; cherchez — vous trouverez»`). |

### 🟨 P2 · Pages spécialisées

| Route                            | Impact | Effort | Issues                                                                                                                                                                                     |
| -------------------------------- | ------ | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **/dons**                        | P2     | M      | 2×3 cards uniformes, badge `66% DÉDUCTIBLE` sur chaque (répétition visuelle), side-tab border-l-4 (anti-pattern), CTA "Faire un don" répété 6×.                                            |
| **/demarches**                   | P2     | M      | 7 cards en colonne, eyebrows par section. Card "Obsèques" avec badge URGENT rouge → travailler la hiérarchie (Obsèques en premier visuellement, autres en grille plus fine).               |
| **/equipe**                      | P2     | M      | 5 sections × cards avatar+paroisse. Avatars en cercle couleur paroisse = très bien. Mais le pattern se répète 5×. Card "1 issue X" sur Sœur Marie-Claire = popup système orphelin (bug ?). |
| **/veille-obseques**             | P2     | S      | Hero rose + numéro téléphone → propre. "DÉMARCHES IMMÉDIATES" en eyebrow + 3 cards icône+titre → OK.                                                                                       |
| **/newsletter**                  | P2     | S      | Formulaire propre, label "(facultatif)" en couleur peu lisible (gris très clair), envelope icon en haut bien.                                                                              |
| **/communaute/annonces/publier** | P2     | S      | Page de publication (form). Pas screenshot complet visible. À recapturer.                                                                                                                  |
| **/vie-paroisse**                | P2     | S      | Empty state pâle ("Aucun événement pour ces critères."), tabs `Mariages / Baptêmes / Décès` avec icônes — propre. Le "❤" pour Mariages est trop social-media.                              |
| **/recherche**                   | P2     | S      | Tabs catégories + search bar, ressemble à une recherche moderne. Empty state = blanc total → ajouter mini-suggestions.                                                                     |

### 🟦 P3 · Pages légales / utilitaires

| Route                                                      | Impact               | Effort | Issues                                                                                                                                                     |
| ---------------------------------------------------------- | -------------------- | ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **/cgu, /mentions-legales, /politique-de-confidentialite** | P3                   | S      | H1 Playfair gigantesque (très bien), mais corps "Version — — en vigueur depuis le —" = placeholder visible (pas de version remplie). À remplir ou masquer. |
| **/offline**                                               | P3                   | S      | **Bien**. Hero icône bougie + h2 "Tu es hors connexion" + 2 cards (Accueil, Lectures du jour). À conserver.                                                |
| **/newsletter/confirmation-reussie**                       | P3                   | S      | Page de confirmation à voir.                                                                                                                               |
| **/connexion**                                             | déjà P0              |        |                                                                                                                                                            |
| **/notifications, /onboarding, /parametres**               | (redirect connexion) |        | À couvrir dans une seconde vague avec auth.                                                                                                                |

---

## D. Roadmap d'itération recommandée

**Étape 0 — Foundation cleanup (avant toute itération route)** · S, ~1-2h

1. Supprimer/déplacer le composant orphelin "N" overlay
2. Réparer les labels coupés de la bottom nav
3. Désactiver/repenser le banner Connexion intrusif sur l'accueil
4. Lift global : un seul eyebrow par page (audit et purge)
5. Supprimer les `border-l-4` / `borderLeft: 3px solid` sur calendrier, dons, lexical
6. Audit des em-dashes (`—` → `,` ou `:` ou `(`) sur le frontend

**Étape 1 — Pages signature (P0)** · L, ~6-8h 7. Refonte hero accueil (deep-sage gradient warm + ochre, direction 2) 8. /prier : empty/loading states + Saint du jour visuel 9. /communaute : varier la grille pour hiérarchiser (Calendrier = hero, autres = liste)

**Étape 2 — Pages feed (P1)** · L, ~6-8h 10. /communaute/calendrier : refonte EventItem sans side-tab 11. /annonces et /communaute/annonces : H1 plus fort, cards moins génériques 12. /communaute/benevolat : déduplication + un seul badge max par card 13. /communaute/groupes : remplacer placeholder image par accent typo

**Étape 3 — Pages spécialisées (P2)** · M, ~4-6h 14. /dons : varier les cards, retirer badge `66% DÉDUCTIBLE` répétitif 15. /demarches : Obsèques en hero, autres en liste 16. /equipe : factoriser le pattern card-section

**Étape 4 — Pass final** · M, ~2-4h 17. /cgu et légales : remplir les placeholders ou masquer 18. /vie-paroisse, /recherche : empty states travaillés 19. Lint propre, smoke tests, recapture baseline ➜ comparaison avant/après

**Total estimé** : 25-30h de travail effectif. Avec le pattern d'itération route-par-route + checkpoint visuel, prévoir 35-40h sur 3-5 sessions.

---

## E. Ce qui marche déjà — à ne PAS toucher

- **Palette sage AURA** : cohérente, OKLCH-able, déjà mappée à Tailwind. ✅
- **Playfair Display + Geist** : couple display + sans rigoureux, conforme DESIGN.md. ✅
- **Sélecteur de paroisse** (Bethléem actif vert deep, autres en tinted dot) : forme, position et identité OK. ✅
- **/connexion** : la page la plus aboutie. Playfair italic centré + oiseau + bouton vert deep + Google. À garder comme référence d'exécution. ✅
- **/offline** : empty state pédagogique avec 2 cards de fallback. ✅
- **Footer** (Mentions légales · CGU · Politique · DPO + Plausible cookie-less mention) : sobre, correct. ✅
- **Structure des routes** : kebab-case français cohérent, IA naturelle. ✅

---

## F. Décisions à prendre avant Étape 1

Tu auras à arbitrer 3-4 choix à fort impact visuel avant que je touche au hero de l'accueil. Je te les ferai en QCM avec mocks visuels (cf. ta préférence : "à chaque fois une interprétation visuelle si tu as des doutes") :

1. **Hero accueil** : deep-sage filled avec gradient warm direction 2 (mocks 2), ou rester sur la version actuelle plus claire et juste polir ?
2. **Section "Aujourd'hui" home (Intention / Saint du jour)** : garder le 2-cards style ou fusionner en un seul bloc éditorial type "Une intention, un saint — aujourd'hui" ?
3. **Section "Explorer" home** : supprimer (redondant avec navbar bottom) ou la transformer en quelque chose de plus utile (raccourcis adaptatifs ?) ?
4. **Réactions sociales** (♡ 💬 ↗ sur cards de vie de paroisse, mariages) : adoucir (juste 🙏 + count) ou supprimer du feed et garder uniquement sur la fiche détail ?
