# Refonte contributeur 2026-06 — « publier comme on poste »

Source de vérité de la refonte structurelle + visuelle de l'espace contributeur (`/c/*`).
Design system : `DESIGN.md` v3 (direction A — blanc/zinc/encre, aurora carte, dock pilule,
HeroUI v3). Décisions fonctionnelles validées par l'utilisateur le 2026-06-11/12.

## Principe

L'espace contributeur est utilisé par des **bénévoles non techniques**. L'expérience cible
est celle d'un réseau social moderne : on **poste** (un seul geste, un seul composer), on
**voit son contenu** (une seule bibliothèque), on **modère** (une seule inbox). Fini la
machine à gaz : 6 listes + 6 formulaires + 1 menu fourre-tout deviennent 4 destinations.

## Décisions d'écrémage (validées)

- **Supprimés** : invitations QR (collections + routes + UI), `/c/role`, `/c/plus`
  (rehomé ici), export RGPD automatique (ExportJobs → process manuel par email).
- **Conservés** : petites annonces, feuille paroissiale PDF, newsletter/digest, iCal privés.
- **Dormants non exposés** : sync WordPress (stub Epic 8) — aucune UI dans la refonte.
- **À compléter pendant la refonte** : prévisualisation avant publication, programmation
  de publication, notifications de publication réelles, transcription homélies (Groq).

## Nouvelle architecture d'information

Dock flottant 5 emplacements (le 3ᵉ est le bouton Publier, central, proéminent) :

| Dock            | Route           | Contenu                                                                                                                                                                                                                                                                            |
| --------------- | --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Accueil         | `/c`            | Dashboard adaptatif par rôle (données réelles) : « À traiter » (modération, brouillons, intentions en attente), prochaines publications programmées, raccourcis.                                                                                                                   |
| Contenu         | `/c/contenu`    | **Bibliothèque unifiée** de tout le contenu de l'utilisateur/ses paroisses : annonces, événements, homélies, vie de paroisse, missions, groupes. Filtres type/statut/paroisse, recherche. Remplace les 6 listes.                                                                   |
| **Publier** (+) | `/c/publier`    | **Composer unifié plein écran** : choix du type (6 tuiles) → formulaire fluide → **preview live** → Publier / Programmer / Brouillon. Remplace `annonces/nouvelle`, `evenements/nouveau`, `vie-paroisse/nouveau`, etc.                                                             |
| Modération      | `/c/moderation` | **Inbox unifiée** : signalements, commentaires flaggés, vérifications de comptes, intentions à approuver. Tri par urgence, actions un geste. Visible modérateur/prêtre/super-admin (sinon remplacé par Équipe pour prêtre, Groupes pour contributeur — règle existante conservée). |
| Profil          | `/c/profil`     | Mon compte, mes paroisses, préférences notifs, apparence + accès secondaires : Équipe, Newsletter, Feuille paroissiale, Paramètres globaux (super-admin), déconnexion. Rehome l'utile de feu `/c/plus`.                                                                            |

Alertes (notifications in-app) : icône cloche dans la top bar → `/c/alertes`
(renommage de `/c/notifications`, conforme B0 « la destination s'appelle Alertes »).

### Redirections (pas de 404)

`/c/annonces`, `/c/evenements(/liste)`, `/c/homelies`, `/c/missions`, `/c/groupes`,
`/c/vie-paroisse` → `/c/contenu?type=…` ; `*/nouvelle|nouveau` → `/c/publier?type=…` ;
`/c/notifications` → `/c/alertes` ; `/c/plus` → `/c/profil` ; `/c/compte` → `/c/profil`.
Les détails (`/c/vie-paroisse/[id]`, `/c/missions/[id]/volontaires`,
`/c/moderation/*/[id]`, `/c/equipe/[id]`) restent des routes propres.

## Le composer (`/c/publier`)

1. **Étape type** : 6 tuiles (Annonce, Événement, Homélie, Vie de paroisse, Mission,
   Groupe) avec icône Lucide sur tuile pastel (B0). Pré-sélectionnable par query param.
2. **Étape contenu** : un seul écran scrollable par type (pas de wizard multi-pages),
   champs dans l'ordre d'importance, paroisse en chip-selector, médias en drag/tap,
   éditeur Lexical réduit aux features utiles.
3. **Preview live** : bascule « Aperçu » qui rend la carte/page telle qu'elle apparaîtra
   côté paroissien (réutilise les composants du front public).
4. **Barre d'action sticky** : Brouillon · Programmer (date picker) · Publier.
   Statuts review/badwords inchangés côté Payload (hooks conservés tels quels).

## Ce qui ne change PAS

- Collections, hooks, access control Payload : **intacts** (la refonte est frontend).
- L'admin Payload `/admin` reste pour le super-admin (outillage de secours).
- Le worker crons, les API `/api/admin/*` et `/api/moderation/*` : réutilisés tels quels
  par les nouveaux écrans (ils étaient déjà aboutis, seuls les écrans étaient en mockup).

## Style (rappel des invariants v3 pour `/c`)

Fond blanc pur, neutres zinc, action encre `#0B1220`, dock pilule flottant (blur 20,
détaché 14px), top bar glass hairline, display 34/28/22 avec 1-2 mots Instrument Serif
italic, tuiles pastel `#FFF7E0`/`#EEF4FF`/`#FFEEF0` pour les icônes uniquement, aurora
en carte 20px réservée à l'accueil `/c` et `/c/connexion`, HeroUI v3 comme base de
composants, Lucide stroke 2, motion 150/500ms débrayée par reduced-motion, AAA partout.
`app/(contributeur)/c/tokens.css` est réécrit sur ces valeurs (plus de crème v2).
