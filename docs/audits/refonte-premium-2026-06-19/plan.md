# Plan de refonte premium — Audit visuel exhaustif 2026-06-19

> Branche `feat/rework-design-inspiration`. Audit multi-agents (11 clusters, 64 écrans
> capturés mobile+desktop, espaces **paroissien** + **contributeur**). Sources :
> `screenshots/` (71 PNG), `findings-digest.txt` (P0/P1 + directions), `findings-raw.json`
> (244 findings structurés). Score « slop » moyen **1.27** (0 = app native premium ↔ 3 = site
> de paroisse daté). Verdict : socle sain (a11y, microcopy, empty states, identité Ollio), mais
> finition tactile, adoption HeroUI, desktop et cohérence du vocabulaire de composants restent
> en dessous de l'ambition « native premium ». 10 P0 = vrais défauts fonctionnels.

## Synthèse : 11 thèmes systémiques (récurrents sur les 2 espaces)

| #   | Thème                                                                                                                                                                                                | Portée        | Levier |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- | ------ |
| T1  | **HeroUI sous-adopté** : 0 HeroUI sur tout le paroissien public + compte ; ~5 % sur /c dashboard/publier/profil. Le mandat « énormément de HeroUI » n'est tenu qu'à /connexion.                      | Les 2 espaces | ★★★★★  |
| T2  | **Aucun layout desktop** : chaque écran = colonne mobile 760px centrée dans 1440px, vide latéral massif.                                                                                             | Les 2 espaces | ★★★★   |
| T3  | **Surfaces plates, zéro feedback tactile** (press-state/ombre/ripple absents) : « admin sobre » au lieu de « natif ».                                                                                | Les 2 espaces | ★★★★★  |
| T4  | **Cibles tactiles < 44px** : chips 36px, toggles 24-32px, filtres, boutons modération. Régression persona 50-80 ans.                                                                                 | Les 2 espaces | ★★★★   |
| T5  | **Vocabulaire de composants fracturé** : îlots shadcn + inline maison + HeroUI en patchs ; 2 systèmes de settings-row, 3 tailles de toggle, 2 systèmes de chip, selects/date/file natifs non stylés. | Les 2 espaces | ★★★★   |
| T6  | **« Card slop »** : cartes identiques répétées (homélies, missions, équipe, dons×6, picker publier, profil) — anti-pattern banni, aucune hiérarchie.                                                 | Les 2 espaces | ★★★    |
| T7  | **Eyebrow majuscule tracké à chaque section** (réglages, newsletter, mentions) — anti-pattern banni, registre « panneau admin ».                                                                     | Paroissien    | ★★     |
| T8  | **Bug dock-overlap** : `padding-bottom` manquant sous le dock flottant (profil, notifs, apparence, confidentialité, dernier champ composer).                                                         | Les 2 espaces | ★★★    |
| T9  | **Registre tu/vous incohérent** (newsletter tutoie vs vouvoiement partout).                                                                                                                          | Paroissien    | ★      |
| T10 | **Écrans démo non câblés** : audit, suspendus, newsletter, /c/parametres = données fictives crédibles + fuites QA (`[FIX-C2]`, `[AUDIT]`, emoji 🔊).                                                 | Contributeur  | ★★★    |
| T11 | **Gardes manquantes sur actions à fort impact** : envoi newsletter (1248), test push (1098), mode maintenance, lever suspension — aucune confirmation/preview.                                       | Contributeur  | ★★★    |

## Direction créative (north star)

Faire basculer l'app de « site de paroisse soigné » à **« app iOS native premium »** — sans
perdre la chaleur « Prie en chemin » ni l'accessibilité senior. Les surfaces clés deviennent des
**widgets vivants** :

- **Accueil** = widget « Prochaine messe » à la Météo/Calendar (compte-à-rebours qui se réchauffe à l'approche, micro-parallax aurora).
- **Prier** = compagnon Apple Books (à-la-une homélies, réglage de taille de texte persistant, intentions optimistes avec micro-flamme).
- **Publier (contributeur)** = bottom-sheet depuis le FAB (geste natif, pas une page).
- **Listes /c** = surface de travail directe à la Mail iOS (swipe-to-action, actions par ligne).
- **Modération** = tri à une main à la boîte mail premium (swipe-to-moderate, master-detail desktop).
- **Réglages** = listes inset-grouped iOS 17 (master switch, autosave silencieux, split-view desktop).

**Frontière HeroUI ↔ identité** (contrat déjà posé sous `.c-app`, à étendre) : HeroUI v3 pour
**champs, feedback, overlays, listes, navigation** ; **maison** pour l'identité métier (aurora,
ParishChip, StatusChip, KpiTile, dock flottant, hero éditorial). Tout HeroUI reste thémé sur les
tokens Ollio (encre `#0B1220`, zinc, radius {12, 9999}) pour ne JAMAIS importer le look HeroUI par défaut.

---

## P0 — Défauts fonctionnels (lot bug-fix prioritaire, rapide)

| #   | Écran                        | Défaut                                                                                  | Correctif                                                                         |
| --- | ---------------------------- | --------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| B1  | /veille-obseques             | Bouton « Partager » **mort** (server component, pas d'onClick)                          | Composant client `navigator.share` + fallback copie/toast, ou retirer             |
| B2  | /communaute/annonces/publier | Date d'expiration en **input natif format US** `mm/dd/yyyy`                             | HeroUI DatePicker FR (jj/mm/aaaa, min/max 30j)                                    |
| B3  | /parametres/profil           | La **Bio affiche le HTML brut** (`<p><strong>…`)                                        | Rendu texte/rich-text, jamais les balises                                         |
| B4  | /prier/intentions            | Feed coupé par le dock + fallback **texte brut** (pas skeleton)                         | padding-bottom + HeroUI Skeleton                                                  |
| B5  | /communaute/calendrier       | Empty state **hors design-system** (emoji 📅, tokens shadcn, ghost-card)                | Réécrire aux tokens Ollio + icône Lucide + CTA de sortie                          |
| B6  | /c/contenu (listes)          | **Aucune action par ligne** : publier un brouillon force l'ouverture du composer        | Menu kebab par ligne (Publier/Programmer/Brouillon/Archiver) + optimistic + toast |
| B7  | /c/vie-paroisse              | Route liste **manquante → 404**                                                         | Créer la route-alias redirect vers `/c/contenu?type=vie-paroisse`                 |
| B8  | /c/\*                        | La 404 servie sous /c est celle du **frontend public**                                  | `app/(contributeur)/c/not-found.tsx` (CFrame + dock + retour dashboard)           |
| B9  | /c/parametres                | **Toggles non accessibles/non interactifs** (`<div class=toggle>`) sur Maintenance/Push | HeroUI Switch réels + AlertDialog sur action destructive                          |
| B10 | /c/newsletter                | **Envoi à 1248 abonnés sans confirmation/loading/preview** + toggles fantômes           | HeroUI Modal récap+preview, Button isPending, Switch réels                        |

---

## FONDATIONS (transversal — à faire en premier, débloque tout le reste)

- **F1 — Étendre le thème HeroUI-Ollio hors `.c-app`.** Scope `.account-app` (compte paroissien) + scope frontend public, mapping tokens (encre/zinc, radius {12,9999}, ombres) pour que HeroUI hérite de l'identité Ollio. **Prérequis de T1 et de tout le reste.**
- **F2 — Passe globale cibles tactiles + dock-padding.** Plancher 44px (chips, toggles, filtres, boutons) ; `padding-bottom` sous le dock sur toutes les pages concernées. Corrige T4 + T8.
- **F3 — Système de profondeur tactile.** Une recette unifiée press-state + ombre douce + ripple sur surfaces pressables (HeroUI Card isPressable + utilitaire maison). Corrige T3 — **plus gros levier slop 1-2 → 0**.
- **F4 — Unification du vocabulaire de composants.** Éliminer les îlots shadcn + inputs natifs (select/date/file) ; un seul SettingsRow, un seul Switch, un seul Chip, un seul Field. Corrige T5.
- **F5 — Nettoyage éditorial / anti-patterns.** Retirer les eyebrows par-section (T7), uniformiser vouvoiement (T9), purger tags QA + emojis (T10 partiel), corriger glyphes Unicode → SVG/Lucide.

---

## EPICS PAROISSIEN

- **A1 — Accueil widget vivant + desktop.** Carte « Prochaine messe » en widget (countdown qui se réchauffe, micro-parallax aurora, CTA itinéraire conditionnel) ; réchauffer la bande « Urgence obsèques » (carte douce, tel: cliquable) ; layout desktop « now/next » 2 colonnes + colonne contexte sticky ; aérer le footer ; WelcomeToast HeroUI bien placé.
- **A2 — Prier compagnon.** Unifier les surfaces (homélies + intentions héritent du soin du hub) ; homélies « à la une + liste compacte » (durée, extrait, vignette paroisse) ; intentions HeroUI (Textarea + compteur, Checkbox, Button isLoading, insertion optimiste + micro-flamme, Skeleton) ; onglets office HeroUI Tabs ≥44px ; réglage de taille de texte persistant (lecture longue), sommaire scroll-spy desktop.
- **A3 — Communauté tactile.** /publier → HeroUI Select (catégorie/paroisse en chips dot), DatePicker FR (B2), zone photo stylée, compteurs ; calendrier vue Mois (pastilles paroisse) + empty state (B5) ; bénévolat : jauges de places + avatars + CTA primaire encre 44px + micro-interaction d'engagement ; annonces : ratio image homogène + shared-element vignette→détail ; un seul variant de carte pressable.
- **A4 — Paroisses & info (hub territorial).** Fiche paroisse = hub : liens contextuels croisés (Équipe/Vie/Démarches pré-filtrés de CETTE paroisse), prochaine messe sticky, desktop 2 colonnes (hero + sidebar contact/itinéraire) ; équipe en liste inset-grouped iOS (curé en carte riche, reste en HeroUI User) + photos ; donner enfin une présence à la couleur des 5 paroisses ; FAQ démarches en Accordion ; B1 (partage obsèques).
- **A5 — Conversion (dons/newsletter/recherche/onboarding).** /dons hero lumineux (variant `or` au lieu d'ink), layout « Today » (Denier vedette + montants chips + déduction live + grille compacte) ; newsletter HeroUI + preview du digest + vouvoiement (T9) ; recherche Skeleton (pas spinner) ; onboarding premium (couleur paroisse révélée, maquette de notif avant permission) — re-capturer en session fraîche.
- **A6 — Compte perso iOS-settings.** Scope `.account-app` (F1) ; listes inset-grouped, carte profil cliquable en tête ; notifs : master switch + Accordion + préréglages ; confidentialité : autosave silencieux (supprimer l'overlay plein écran), récap « qui voit quoi » ; profil : avatar + badge caméra + ActionSheet, B3 (HTML bio), label Email ; dock-padding (F2/T8) ; desktop split-view ; Switch/RadioGroup/Slider HeroUI réels.

## EPICS CONTRIBUTEUR

- **C1 — Chrome + Publier-sheet + dashboard vivant.** FAB « + » → bottom-sheet HeroUI Drawer (grabber, picker 5 types en liste groupée, swipe-to-dismiss) ; desktop : dock → rail latéral / nav top-bar ≥lg ; dashboard « aujourd'hui » unique carte adaptative (vide → invitation aurora ; en attente → liste actionnable) ; remplacer l'icône d'empty qui ressemble à un spinner ; verrouiller les résidus de dev (avatar « N », prénom technique).
- **C2 — Listes = surface de travail.** Actions par ligne (B6 : kebab HeroUI Menu + swipe-to-action mobile, optimistic + toast) ; desktop HeroUI Table (colonnes + sélection multiple + barre groupée) ; métadonnées typées (date événement + countdown, remplissage mission + anneau, date liturgique homélie) ; regroupement par statut en « Tous » ; filtres HeroUI Chip avec masque de fondu ; supprimer le double-loading des 5 routes-alias (redirect pur) ; B7 (route vie-paroisse) + B8 (404 /c).
- **C3 — Création guidée.** Sticky bar vivante (coches vertes de complétion, micro-ressort à la validité) ; compteurs de caractères live ; validations croisées (Fin ≥ Début) ; desktop split-view éditeur/preview (PreviewCard existe) ; réserve de scroll basse ; chips → HeroUI ToggleButtonGroup 44px, Select si >8 options ; bandeaux → HeroUI Alert ; RGPD vie-paroisse opt-in par défaut.
- **C4 — Modération.** Swipe-to-moderate (approuver/refuser + haptique + undo) ; desktop master-detail (liste + panneau décision) ; câbler ou dégrader honnêtement audit + suspendus (T10) ; ConfirmDialog sur TOUTE action à conséquence (lever suspension incluse, T11) ; unifier la stack feedback (signalement-modal shadcn+sonner → HeroUI Modal+Toast) ; purger emojis/tags QA ; Tabs à badges pour les segments.
- **C5 — Compte contributeur.** Remplacer 100 % des toggles fantômes par HeroUI Switch (B9 + a11y) ; gardes/feuilles de confirmation sur envoi newsletter/test push/maintenance (B10, T11) ; filtres équipe (Tabs) + recherche (Input lg 16px) fonctionnels ; corriger micro-typographie <12.5px + troncatures ; un seul vocabulaire Switch/Chip.

## CLÔTURE

- **Z1 — Re-capture + re-critique.** Re-screenshot des deux espaces, re-run de l'audit multi-agents, comparaison du score slop, baseline de régression visuelle.

---

## Exécution autonome proposée

1 workflow multi-agents par epic/fondation (instances parallèles), isolation worktree si édits
concurrents. Ordre : **P0 (B1-B10) → Fondations (F1-F5) → epics paroissien (A1-A6) → epics
contributeur (C1-C5) → clôture (Z1)**. Commits groupés au fil des caps validés sur
`feat/rework-design-inspiration` ; **aucun deploy Vercel** sans demande explicite ; pushs groupés
(économie de builds Hobby). Vérifs à chaque cap : `tsc`, `eslint`, suite unit, screenshot+Read.
