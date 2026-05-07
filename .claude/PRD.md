# PRD.md — Paroisse Nîmes Sud-Ouest

## Résumé produit

Webapp communautaire PWA pour les 5 paroisses catholiques de l'ensemble Nîmes Sud-Ouest. L'application sert de hub quotidien pour les paroissiens : consulter les horaires, lire les textes du jour, suivre la vie de sa paroisse, participer à la communauté, et recevoir les annonces. Le CMS intégré (Payload) permet aux prêtres et bénévoles de publier du contenu depuis n'importe quel appareil.

**Sous-projet de** : nimes-catholique.fr (diocèse de Nîmes, WordPress, géré par Hybride Conseil)
**Product owner** : Samy (super-admin, développeur, formation des contributeurs)

## Problème

Les 5 paroisses de Nîmes Sud-Ouest n'ont pas de présence digitale propre. L'information est dispersée entre une page statique sur le site du diocèse, des feuilles paroissiales papier, et le bouche-à-oreille. La communauté vieillissante manque d'un outil accessible, et les jeunes paroissiens n'ont aucun point d'entrée numérique. Les prêtres et bénévoles gèrent l'information à la main, en dupliquant les efforts.

## Utilisateurs cibles

| Persona | Besoin principal | Fréquence |
|---------|-----------------|-----------|
| Paroissien régulier (50-80 ans) | Horaires de messe, annonces de sa paroisse, décès/mariages | Quotidien |
| Jeune paroissien (15-35 ans) | Événements, bénévolat, communauté, app moderne sur le téléphone | Hebdomadaire |
| Prêtre | Publier homélies, pensées, gérer les annonces de toutes les paroisses | Quotidien |
| Secrétaire / bénévole | Mettre à jour les horaires, événements, annonces de sa paroisse | Plusieurs fois/semaine |
| Visiteur occasionnel | Trouver les horaires de messe, l'adresse d'une église | Ponctuel |

## Exigences fonctionnelles

### FR-01 : Sélecteur de paroisse
L'utilisateur choisit sa paroisse dans une barre de pilules en haut de l'accueil. Tout le contenu de la page se met à jour dynamiquement (annonces, horaires, événements, photo de couverture, vie paroissiale). La paroisse sélectionnée est mémorisée dans le profil. L'utilisateur peut changer à tout moment sans rechargement.

### FR-02 : Horaires de messe
Affichage du prochain créneau de messe pour la paroisse sélectionnée, avec countdown. Les horaires sont gérés dans le CMS avec distinction été/hiver. Les messes spéciales (baptêmes, fêtes) sont des événements qui apparaissent en surbrillance.

### FR-03 : Lectures du jour (API AELF)
Page "Prier" affichant la 1ère lecture, le psaume, la 2ème lecture (si applicable), et l'évangile du jour. Source : api.aelf.org. Cache quotidien. Saint du jour avec courte biographie. Calendrier liturgique avec la couleur du temps en cours.

### FR-04 : Annonces paroissiales
Feed vertical d'annonces. Chaque annonce est liée à une ou plusieurs paroisses. Catégories : liturgie, solidarité, jeunesse, événements, travaux, vie de la paroisse. Réactions (🕊️🙏❤️✝️) et commentaires (utilisateurs vérifiés uniquement). Date d'expiration optionnelle. Les annonces les plus récentes remplacent les anciennes.

### FR-05 : Vie de la paroisse
Section sur l'accueil affichant les derniers événements de vie : décès, mariages, baptêmes. Propre à chaque paroisse. Publication par les contributeurs.

### FR-06 : Homélies et mot du curé
Les prêtres publient texte et/ou audio. Notification push configurable. Réactions et commentaires. Archivage automatique.

### FR-07 : Intentions de prière
Formulaire privé pour soumettre une intention. Les intentions validées apparaissent dans la section "Prier" (anonymisées ou nominatives selon le choix). La paroisse peut aussi publier des intentions communautaires.

### FR-08 : Calendrier
Calendrier filtrable : événements communs à l'ensemble + événements propres à chaque paroisse. Gestion des événements récurrents. Inscription aux événements à places limitées. Export .ics par sous-calendrier (liturgique, paroisse X, diocèse). Sync automatique avec le calendrier WordPress du diocèse via hook.

### FR-09 : Annuaire des groupes
Liste de tous les groupes et mouvements (scouts, chorale, EAP, catéchèse, Équipes Notre-Dame, Conférences St-Vincent, etc.). Chaque groupe a un mini-espace : description, responsable, membres, actualités, documents.

### FR-10 : Bénévolat
Tableau des missions à pourvoir : porter l'eucharistie aux malades, nettoyage d'église, accueil, etc. Un paroissien peut se porter volontaire ou proposer son propre charisme. Notification quand une mission correspond à sa paroisse.

### FR-11 : Messagerie privée
Messages privés asynchrones entre paroissiens vérifiés. Pas de chat en temps réel. Pour les petites annonces et l'entraide. Modération possible par les modérateurs.

### FR-12 : Notifications
Centre de notifications type réseau social. Groupées par type (annonces, homélies, événements, communauté, bénévolat). Badge compteur sur l'icône de la navbar. Push notifications (Web Push) configurables par type dans les paramètres.

### FR-13 : Profil et paramètres
Nom, paroisse d'appartenance, photo (illustrations de saints par défaut ou photo personnelle), rôles, champs facultatifs. Configuration granulaire des notifications. Mode clair/sombre + détection système. Sélection des calendriers à synchroniser. Suppression de compte et export de données.

### FR-14 : Feuille paroissiale auto-générée
À partir des annonces, horaires et intentions de la semaine, génération automatique d'un PDF prêt à l'impression. Déclenché par un hook Payload à chaque modification. Téléchargeable depuis l'accueil.

### FR-15 : Onboarding PWA
À la première visite : prompt pour ajouter à l'écran d'accueil (avec explication de la valeur). Demande de notifications avec contexte. Choix de la paroisse. Sélection des types de notifications. 3-4 écrans max, skippable.

### FR-16 : CMS contributeur
Interface Payload CMS accessible sur `/admin`. Dashboard ergonomique et moderne. Publication avec workflow brouillon → relecture → publication. Éditeur riche (Lexical) avec blocs custom (horaires de messe, intention de prière). Permissions par paroisse. Mobile-friendly.

### FR-17 : Modération
Dashboard de modération pour les bénévoles. Validation des nouveaux comptes (utilisateur → utilisateur vérifié). Modération des commentaires. Filtre automatique de mots. Interface ergonomique pour que les bénévoles aient envie d'y consacrer du temps.

### FR-18 : Section dons
Page avec les différentes missions pour lesquelles donner. Redirection vers donnons-gard-catholique.fr ou intégration future si accès API. Liens par campagne.

## Exigences non-fonctionnelles

### NFR-01 : Performance
- Lighthouse mobile : 90+ (Performance, Accessibility, Best Practices, SEO)
- First Contentful Paint < 1.5s sur 3G
- Time to Interactive < 3s sur Android entrée de gamme
- Navbar Liquid Glass avec fallback CSS pour GPU faibles

### NFR-02 : Accessibilité
- WCAG AAA
- Taille de texte minimale 16px, ajustable
- Navigation clavier complète
- Compatibilité lecteur d'écran
- Contraste 7:1 minimum

### NFR-03 : PWA
- Installable sur iOS et Android
- Mode offline : lectures du jour, horaires, shell de l'app
- Push notifications

### NFR-04 : SEO
- SSR pour les pages publiques
- Schema.org (Church, Event, Place)
- Sitemap XML dynamique
- Pages SEO par paroisse
- Objectif : 2ème position sur "messe Nîmes", "paroisse Nîmes sud-ouest"

### NFR-05 : Sécurité et RGPD
- Chiffrement au repos (Supabase natif)
- Authentification sécurisée (Supabase Auth)
- Politique de confidentialité et CGU
- Droit à la suppression et à l'export
- Données utilisées uniquement pour le fonctionnement

### NFR-06 : Disponibilité
- Uptime cible : 99.5%+ (Cloudflare Pages)
- Backup quotidien de la base de données (Supabase)
- Monitoring uptime (UptimeRobot)

### NFR-07 : Maintenance
- Développeur solo (Samy) avec Claude Code
- Contributeurs bénévoles pour le contenu via Payload CMS
- Pas de compétence technique requise pour les contributeurs
