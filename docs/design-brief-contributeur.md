# Brief design — App PWA Contributeur

> Spec à passer à Claude Design (ou tout designer) pour produire les écrans de l'application dédiée aux **contributeurs** (prêtres, bénévoles, modérateurs) de l'ensemble paroissial **Nîmes Sud-Ouest** (5 paroisses).
>
> Cette app vient en complément de l'app **Paroissien** (publique, déjà en cours de finition) — même groupe d'utilisateurs peuvent installer les deux en PWA sur leur écran d'accueil.

---

## 1. Contexte projet

**Domaine** : `admin.nimes-sud.catholique.fr` (PWA distincte de `nimes-sud.catholique.fr` paroissien)

**Audience** : ≈ 30 contributeurs (5 prêtres + ~25 bénévoles, modérateurs, secrétaires de paroisse). Usage régulier mais pas intensif (quelques minutes par jour, pics les jeudis/vendredis pour préparer le week-end).

**Backend** : Payload CMS v3 (mêmes collections, hooks, validation, access control que l'app paroissien). L'app contributeur appelle ces APIs via `getPayload()` server-side — pas d'interface Payload auto-générée, **interface entièrement custom**.

**Stack frontend** : Next.js 15 App Router, React 19, Tailwind v4, Radix UI primitives, react-hook-form + Zod, sonner pour les toasts. **Aucune dépendance `@payloadcms/ui`**.

**Design system existant** : "Aura" — palette verte/orange paroisse, typographie Playfair Display + Geist Sans + Geist Mono, accent sur la sérénité et la lisibilité. Cohérence visuelle obligatoire avec l'app paroissien.

---

## 2. Les 5 paroisses (donnée structurante)

| Slug                     | Nom                    | Couleur tag          |
| ------------------------ | ---------------------- | -------------------- |
| `bethleem`               | Bethléem               | `#c58a3d` orange     |
| `notre-dame-des-enfants` | Notre-Dame des Enfants | `#4a6e94` bleu       |
| `caissargues`            | Caissargues            | `#8e4a6e` magenta    |
| `saint-pierre`           | Saint-Pierre           | `#b14b4b` rouge      |
| `saint-cesaire`          | Saint-Césaire          | `#5e8b6f` vert sauge |

Quasi tout le contenu est **rattaché à une paroisse** (sauf rares cas inter-paroisses). Chaque contributeur a une ou plusieurs paroisses d'affectation — filtrage par défaut.

---

## 3. Matrice des rôles & permissions

| Rôle                  | Volume                                                                                      | Périmètre                                                                            | Workflow                        |
| --------------------- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | ------------------------------- |
| `super-admin`         | 1-2 pers.                                                                                   | Tout. Gestion des rôles, paramètres globaux, intégrations.                           | Direct publish                  |
| `pretre`              | 5 pers.                                                                                     | Toutes paroisses. Homélies + annonces + intentions + pensées. Gestion de son équipe. | Direct publish                  |
| `contributeur`        | 15-20 pers.                                                                                 | Limité à 1-3 paroisse(s) affectée(s). Annonces, événements, missions de bénévolat.   | Draft → review → publish        |
| `moderateur`          | 3-5 pers.                                                                                   | Transverse. Modération commentaires + comptes utilisateurs + signalements.           | Action immédiate avec audit log |
| `utilisateur-verifie` | Hors scope ici (utilise app paroissien) — peut commenter, réagir, message privé, intentions | —                                                                                    | —                               |

**À retenir pour le design :**

- Le bandeau utilisateur (top-right) doit toujours montrer le **rôle actif** + paroisse(s) d'affectation
- Les actions inaccessibles sont **masquées** (pas grisées) — l'UI s'adapte au rôle
- Un même bouton "Publier" peut signifier "publication immédiate" (prêtre) ou "envoyer pour validation" (contributeur)

---

## 4. Inventaire exhaustif des fonctionnalités

### 4.1 Dashboard d'accueil (`/`)

**Pour tous les rôles** — vue synthétique adaptée :

- **Carte "À faire"** : count des items en attente (commentaires à modérer, brouillons à valider, vérifications de comptes en file)
- **Carte "Mon activité récente"** : 5 derniers contenus créés/modifiés par moi
- **Carte "Activité de mes paroisses"** : 10 derniers contenus publiés dans mes paroisses (par autres contributeurs)
- **Carte "Statistiques semaine"** (super-admin seulement) : nb de paroissiens connectés, nb d'intentions reçues, nb de signalements
- **Bouton flottant + (FAB)** : raccourci création (annonce, événement, intention selon le rôle)

### 4.2 Annonces (`/annonces`)

**Rôles** : `pretre`, `contributeur`, `super-admin`, `moderateur` (lecture)

- **Liste** : tri par date, filtres (paroisse, statut [brouillon/publié/expiré], type [info/urgent/messe/évènement])
- **Recherche** plein texte
- **Création** : éditeur Lexical custom léger (titre, contenu riche, image cover, paroisse(s), date d'expiration, type, mise en avant)
- **Workflow draft → publish** pour `contributeur` (besoin validation prêtre), direct pour `pretre`
- **Édition** avec preview live (rendu Mobile + Desktop)
- **Programmation** : publier à une date future
- **Duplication** d'une annonce existante
- **Archive** / dé-publication
- **Statistiques par annonce** : nb de vues, nb de réactions, nb de partages (lecture seule)

### 4.3 Événements (`/evenements`)

**Rôles** : `pretre`, `contributeur`, `super-admin`

- **Vue calendrier mensuel** (filtrable par paroisse, type)
- **Vue liste chronologique**
- **Types** : messe, sacrement, retraite, kermesse, réunion, autre
- **Création** : titre, description, date début/fin, lieu (avec auto-complete adresse), récurrence (rrule), paroisse(s), inscription requise [oui/non + limite places], visibilité [public/connecté/verifié]
- **Inscriptions** : liste des paroissiens inscrits, export CSV, contact direct, gestion liste d'attente
- **Rappels push** : configurable J-7, J-1, H-2 (envoie auto via worker crons)
- **Édition récurrence** : modifier 1 occurrence vs toute la série

### 4.4 Homélies & Pensées (`/prier/homelies`)

**Rôles** : `pretre`, `super-admin`

- **Liste** : tri par date, filtre prédicateur + paroisse + dimanche liturgique (auto-mapping AELF)
- **Création** : titre, texte (Lexical), audio (upload mp3, transcription auto via Whisper si possible), dimanche liturgique auto-détecté
- **Mode "Pensée du jour"** (variante courte, 1-2 paragraphes)
- **Citations bibliques** : auto-link vers AELF lecture du jour
- **Programmation** : publier dimanche matin auto

### 4.5 Intentions de prière (`/intentions`)

**Rôles** : `pretre`, `moderateur` (lecture/action), `super-admin`

- **Liste** : tri par date, filtres (statut [en attente/priée/déclinée], paroisse, anonyme/identifié)
- **Action "Prier pour"** : marque l'intention comme priée, notifie le demandeur (si abonné)
- **Action "Décliner"** : avec raison (contenu inapproprié, hors mission, etc.) — déclenche modération si nécessaire
- **Affichage messe** : générer la liste imprimable des intentions pour la messe du dimanche

### 4.6 Vie de paroisse — Décès, mariages, baptêmes (`/vie-paroisse`)

**Rôles** : `pretre`, `contributeur` (sa paroisse), `super-admin`

- **Onglets** : Décès / Mariages / Baptêmes / Confirmations / Premières communions
- **Création décès** : nom, dates naissance/décès, lieu obsèques (date+heure+église), photo, hommage texte
- **Lien avec contacts d'urgence** : si famille pré-enregistrée, notification automatique
- **Mariages/Baptêmes/etc.** : formulaire dédié par sacrement
- **Workflow** : direct publish pour pretre, draft → review pour contributeur
- **Publication automatique** sur l'app paroissien feed + dans la feuille paroissiale PDF

### 4.7 Équipe paroissiale (`/equipe`)

**Rôles** : `super-admin`, `pretre` (sa paroisse uniquement)

- **Liste membres** : photo, nom, rôle pastoral, paroisses d'affectation, statut (actif/suspendu/archivé)
- **Profil membre** : édition bio, photo (upload), rôles, paroisses, mission, contact (email/tel public/privé)
- **Invitation nouveau membre** : générer un QR code/lien d'invitation pré-rempli avec rôle + paroisse
- **Affichage public** : toggle "profil visible app paroissien" + ordre d'affichage

### 4.8 Groupes & mouvements (`/groupes`)

**Rôles** : `pretre`, `contributeur`, `super-admin`

- **Liste groupes** : tri par paroisse + thème (caté, scoutisme, chorale, etc.)
- **Création** : nom, description, paroisse(s), responsable(s), créneaux, public cible, contact, photo
- **Membres** : liste des bénévoles inscrits, contact direct

### 4.9 Missions de bénévolat (`/missions`)

**Rôles** : `pretre`, `contributeur`, `super-admin`

- **Liste** : tri par urgence + paroisse + catégorie (eucharistie malades, nettoyage, accueil, animation, etc.)
- **Création** : titre, description, paroisse(s), catégorie, créneaux nécessaires (récurrent ou ponctuel), nb bénévoles requis, contact référent
- **Volontaires** : liste des paroissiens qui se sont proposés, action "Confirmer" / "Décliner", contact direct
- **Statut** : ouverte / pourvue / clôturée

### 4.10 Modération (`/moderation`)

**Rôles** : `moderateur`, `super-admin`

**Sous-onglets** :

- **Signalements** (priorité haute) : commentaires signalés par les paroissiens, actions [Garder / Supprimer / Avertir auteur / Suspendre]
- **Commentaires en attente** : modération a priori si activée
- **Comptes à vérifier** : nouveaux comptes demandant le statut "utilisateur-verifie" (pièce d'identité paroissien)
- **Comptes suspendus** : liste avec date fin de suspension, raison, action lever
- **Audit log** : journal de toutes les actions de modération (filtrable par modérateur, action, période, export CSV)
- **Liste noire mots** : badwords config, ajouter/retirer

**Pattern visuel** : interface type "boîte mail" avec tri par priorité, swipe actions sur mobile.

### 4.11 Newsletter (`/newsletter`)

**Rôles** : `super-admin`, `pretre`

- **Liste abonnés** : count par paroisse, filtres
- **Digest hebdo** : preview du prochain envoi, modifier sélection contenus (toggle inclusion par item), date d'envoi
- **Historique envois** : taux d'ouverture, désabonnements, plaintes spam
- **Envoi manuel** : composer un email exceptionnel (annonce importante, deuil collectif, etc.)

### 4.12 Feuille paroissiale (`/feuille-paroissiale`)

**Rôles** : `pretre`, `contributeur` (sa paroisse), `super-admin`

- **Liste éditions** par paroisse + semaine
- **Aperçu PDF** d'une édition
- **Régénération manuelle** d'une feuille (utile si modif tardive)
- **Configuration** : sections actives par paroisse, ordre, footer custom

### 4.13 Campagnes de dons (`/dons`)

**Rôles** : `super-admin`, `pretre`

- **Liste campagnes** : sync depuis diocèse central
- **Activation/désactivation** par paroisse
- **Stats** : montant collecté (lecture seule, source externe)

### 4.14 Sync WordPress diocèse (`/wp-sync`)

**Rôles** : `super-admin`

- **Dashboard sync** : derniers événements poussés vers WP, status (succès/échec)
- **File d'attente** : items à retry
- **Trigger manuel** : forcer une resync

### 4.15 Backups (`/backups`)

**Rôles** : `super-admin`

- **Historique** : liste des snapshots (DB Supabase, Storage, Meilisearch)
- **Trigger manuel** : créer un snapshot maintenant
- **Restauration** : (lecture seule, action via runbook)

### 4.16 Paramètres globaux (`/parametres`)

**Rôles** : `super-admin`

- **Branding** : nom app, description, logo, couleurs override
- **Paroisses** : édition métadonnées (horaires messes, adresse, contacts)
- **Intégrations** : Resend (email), Meilisearch (recherche), Plausible (analytics), WordPress (sync)
- **Notifications push** : test envoi global
- **Mode maintenance** : activer/désactiver (affiche page dédiée aux paroissiens)

### 4.17 Mes paramètres (`/mon-compte`)

**Pour tous les rôles** :

- Profil (nom, photo, bio)
- Paroisses d'affectation (vue lecture, demande de changement → super-admin valide)
- Préférences notifications (quels événements me notifier : nouveau signalement, brouillon à valider, etc.)
- Thème (light/dark/auto)
- Déconnexion

---

## 5. Architecture de navigation

**Mobile-first** (la majorité des contributeurs utiliseront l'app sur leur téléphone).

### Bottom nav (4 onglets fixes)

```
┌─────────────────────────────────────┐
│  🏠 Accueil  📝 Contenu  🛡️ Modération  ⚙️ Plus  │
└─────────────────────────────────────┘
```

- **Accueil** : Dashboard
- **Contenu** : hub vers annonces/événements/intentions/homélies/vie-paroisse selon rôle (visibilité conditionnelle)
- **Modération** : hub modération (visible pour moderateur + super-admin uniquement, sinon remplacé par "Équipe" pour pretre, "Groupes" pour contributeur)
- **Plus** : drawer avec accès à tout le reste (équipe, groupes, missions, newsletter, feuille paroissiale, dons, wp-sync, backups, paramètres, mon compte)

### Top bar

```
┌──────────────────────────────────────┐
│ ← Titre de la section    🔔  👤     │
└──────────────────────────────────────┘
```

- Bouton retour si profondeur > 1
- Titre = nom de la section actuelle
- 🔔 : count notifications à traiter (badge)
- 👤 : avatar + dropdown (rôle, paroisses, profil, déconnexion)

### Desktop (≥ 1024px)

Sidebar gauche fixe avec navigation hiérarchique complète, top bar simplifiée (juste 🔔 et 👤), zone contenu principale 60% largeur max pour lisibilité.

---

## 6. Patterns UX obligatoires

### 6.1 Liste avec actions

Toute liste de contenu (annonces, événements, etc.) doit avoir :

- **Recherche** plein texte en haut (debounced 200ms)
- **Filtres** : multi-select paroisses, statut, type, période (predef + custom range)
- **Tri** : 3 options max (date desc, date asc, alpha)
- **Pagination** : 20 items par page, infinite scroll mobile, pagination explicite desktop
- **Actions ligne** : tap mobile → bottom sheet avec 3-5 actions / hover desktop → menu kebab
- **Action bulk** : sélection multi-rows + bar d'actions flottante en bas
- **Empty state** : illustration + texte + CTA création
- **Error state** : retry + fallback
- **Loading skeleton** (pas de spinner brut)

### 6.2 Formulaires de création/édition

- **Layout 2 colonnes desktop** (form 60% / preview 40%), **stack vertical mobile** avec tab "Édition" / "Aperçu"
- **Sauvegarde automatique** des brouillons toutes les 10s (toast discret "Enregistré il y a 5s")
- **Validation Zod inline** sous chaque champ
- **Boutons d'action sticky bottom** : "Annuler" (left) + "Brouillon" (center) + "Publier" (right, primaire)
- **Pour contributeur** : "Publier" → "Envoyer pour validation"
- **Confirmation modale** si publication immédiate avec impact (notifs push, email)
- **Indicateur "modifié non sauvegardé"** : warning si tentative de navigation

### 6.3 Workflow draft → review → publish

Spécifique aux contributeurs (pas prêtres) :

```
[Brouillon] → "Envoyer pour validation" → [En attente] →
  (prêtre lit + valide) → [Publié]
  ou
  (prêtre rejette avec commentaire) → [Refusé] → contributeur peut corriger →
```

- Notifications automatiques aux prêtres concernés à chaque transition
- Historique des transitions visible sur la fiche
- Commentaires de rejet conservés

### 6.4 Audit log universel

Toutes les actions admin (création, modification, suppression, modération) → entrée audit log :

- Qui (user + rôle)
- Quand (timestamp)
- Quoi (action + cible)
- Diff (avant/après)
- IP + UA hashés (RGPD)

Accessible via `/audit` (super-admin) avec filtres.

### 6.5 Confirmation destructive

Toute suppression / archivage → modale de confirmation avec :

- Titre clair ("Supprimer cette annonce ?")
- Conséquences listées ("L'annonce ne sera plus visible. Les commentaires seront archivés. Action irréversible.")
- Champ "Tapez SUPPRIMER pour confirmer" pour les actions destructives non réversibles
- Bouton danger en rouge, default cancel en focus

### 6.6 Notifications in-app

Bell icon top-right → drawer avec stream temps réel des événements :

- Nouveau signalement
- Brouillon à valider
- Compte à vérifier
- Action terminée par un collègue
- Sync échouée

Compteur badge, marquer comme lu, archiver, filtrer.

### 6.7 Accessibilité (WCAG AAA cible)

- Contraste minimum 7:1
- Navigation clavier complète (Tab, Shift+Tab, Esc, Entrée)
- Aria-labels sur toutes les icônes
- Focus visible
- Annonces vocales pour les actions destructives
- Taille texte 16px min, ajustable dans paramètres
- Pas d'animations si `prefers-reduced-motion`

---

## 7. Tone, voice, style visuel

### Cohérence avec l'app paroissien

- **Palette Aura** (verts/oranges paroisse, cf. CSS vars `--color-primary`, `--color-secondary`, `--color-paroisse-*`)
- **Typographie** : Playfair Display pour titres, Geist Sans pour body, Geist Mono pour data tech
- **Border radius généreux** (8px+)
- **Ombres douces** (pas d'ombres dures)
- **Espacements aérés** — l'app doit respirer, ce n'est pas une console technique
- **Pas d'emojis** dans l'UI native (sauf très ponctuel pour les statuts)

### Différenciation visuelle

L'app contributeur doit se distinguer subtilement :

- **Accent couleur secondaire** : un peu plus de vert sauge `#5e8b6f` (vs orange dominant côté paroissien) pour signifier "côté production"
- **Icône PWA** : variante de la colombe paroissien sur fond vert sauge au lieu de l'orange
- **Header bar** : un fin liseré vert sauge en haut pour rappeler qu'on est "en mode contributeur"

### Tone of voice

- **Tutoiement** (continuité avec l'app paroissien — communauté chrétienne, proximité)
- **Vocabulaire ecclésial juste** : "publier une annonce paroissiale", "intention de prière", "vie sacramentelle"
- **Pas de jargon tech** : "Brouillon", pas "Draft" ; "Programmé", pas "Scheduled"
- **Bienveillance dans les erreurs** : "Cette adresse semble incomplète. Tu peux préciser ?" plutôt que "Validation error: address required"
- **Encourager l'action** : labels CTAs orientés bénéfice ("Annoncer aux paroissiens" plutôt que "Publier")

---

## 8. Écrans à produire (priorité 1)

Pour une première itération exploitable, livrer en design :

1. **Login / sélection de paroisse** (si multi-paroisses)
2. **Dashboard d'accueil** (vue prêtre, vue contributeur, vue modérateur — 3 variantes)
3. **Liste annonces** + bottom sheet actions
4. **Création/édition annonce** (mobile + desktop)
5. **Calendrier événements** mensuel + vue liste
6. **Création événement** avec récurrence
7. **File de modération** (signalements priorisés)
8. **Vie de paroisse** : création décès + aperçu fiche
9. **Équipe** : liste + édition profil membre
10. **Dashboard analytics** (super-admin) — KPIs hebdo

Pour chaque écran : variants iPhone (390×844), iPad (768×1024), Desktop (1440×900). Light + dark.

---

## 9. Composants library à produire

Liste minimale, à mutualiser avec l'app paroissien quand possible :

- `AppShell` (top bar + bottom nav + main)
- `Sidebar` (desktop only)
- `ListView` (recherche + filtres + tri + items + pagination + empty/error/loading states)
- `ListItem` (avatar/icon + titre + meta + actions)
- `ActionSheet` (mobile bottom sheet pour actions ligne)
- `KebabMenu` (desktop)
- `FormShell` (form layout + sticky actions bar + preview pane)
- `RichEditor` (Lexical headless, toolbar minimale : bold/italic/H2/list/link/img)
- `DateRangePicker`, `MultiSelect` (Radix-based)
- `ParishPill` (badge paroisse coloré)
- `RoleBadge` (badge rôle utilisateur)
- `StatusChip` (brouillon/en attente/publié/refusé/archivé)
- `DiffViewer` (audit log avant/après)
- `ConfirmDestructiveModal`
- `NotificationDrawer`
- `EmptyState` (illustration + CTA)
- `Skeleton` (toute forme : list item, card, form)
- `Toast` (sonner-based, déjà existant)

---

## 10. Critères de succès

L'app est réussie si :

- **Un prêtre peut publier une annonce en < 60s** depuis son téléphone
- **Un modérateur traite 10 signalements en < 5 min** en mode "boîte mail"
- **Aucune action destructive sans confirmation explicite**
- **L'historique de toute action est consultable** dans audit log
- **Une nouvelle bénévole peut comprendre l'interface sans formation** (≤ 5 min d'exploration)
- **L'app est utilisable sur réseau lent** (3G, métro) — skeleton + offline graceful
- **L'app respecte WCAG AAA** sur tous les écrans clés
- **Cohérence visuelle parfaite** avec l'app paroissien (même langage de design)

---

## 11. Hors scope (à ne PAS designer maintenant)

- Multi-langue (FR uniquement v1)
- Gestion des dons en interne (sync externe diocèse)
- Tableau de bord financier
- Messagerie interne entre contributeurs (utilisent WhatsApp/Signal)
- Export comptabilité
- Stats détaillées paroissien (utilisent Plausible)

---

## 12. Références projet

- **Repo** : `nimes-sud.catholique.fr`
- **Design system existant** : voir `app/globals.css` (CSS vars Aura), `components/design-system/primitives.tsx`
- **App paroissien** : à explorer pour cohérence (URL principale `nimes-sud.catholique.fr`)
- **Doc Payload collections** : `collections/` dans le repo (modèle de données source de vérité)
- **CLAUDE.md** : conventions du projet (français, kebab-case routes, force-dynamic, etc.)

---

**Livrable attendu** : maquettes Figma (ou équivalent) des 10 écrans P1 + library de composants documentée, exportable en spec pour développement Next.js.
