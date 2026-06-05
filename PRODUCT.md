# Product

## Register

product

## Users

L'application sert 5 audiences imbriquées autour des paroisses catholiques de Nîmes Sud-Ouest (Bethléem, Notre-Dame des Enfants, Caissargues, Saint-Pierre, Saint-Césaire) :

- **Paroissien régulier (50-80 ans)** — usage quotidien. Cherche horaires de messe de sa paroisse, annonces de sa communauté, vie paroissiale (décès, mariages, baptêmes). Lit l'app le matin sur un téléphone tenu à bras tendu, parfois avec lunettes. Peu à l'aise avec les interfaces tech modernes.
- **Jeune paroissien (15-35 ans)** — usage hebdomadaire. Veut une app moderne sur son téléphone, événements, bénévolat, sentiment d'appartenance. Vient du contexte des apps mobiles natives et n'accepte pas le "site institutionnel pâle".
- **Prêtre (3-5 actifs)** — usage quotidien éditorial. Publie homélies, pensées, annonces sur les 5 paroisses depuis n'importe où. Souvent en mobilité, depuis un téléphone.
- **Secrétaire / bénévole contributeur** — plusieurs fois par semaine. Met à jour horaires, événements, annonces de sa paroisse. Pas de compétence technique. Doit pouvoir publier sans formation.
- **Visiteur occasionnel / non-pratiquant** — ponctuel. Cherche un horaire de messe ou une adresse d'église pour un baptême, un mariage, des obsèques, ou simplement la curiosité d'entrer dans une église. Première impression cruciale : c'est souvent leur seul contact avec l'Église.

Contexte d'usage dominant : **mobile, à la maison ou en mobilité**, lecture ponctuelle de 30 secondes à 3 minutes. Pas un outil de travail concentré.

## Product Purpose

Donner aux 5 paroisses de Nîmes Sud-Ouest un hub digital quotidien qui sert d'abord les gestes répétés — horaires de messe, lecture du jour, vie de la paroisse — et qui ouvre ensuite la communauté (annonces, groupes, bénévolat, entraide). Le CMS embarqué permet aux prêtres et bénévoles de publier sans dépendre du diocèse.

Sous-projet de nimes-catholique.fr (diocèse de Nîmes). Succès = un paroissien ouvre l'app le matin par habitude pour voir l'horaire et le texte du jour, et un visiteur extérieur trouve immédiatement la messe la plus proche.

## Brand Personality

**Lumineux, chaleureux, accueillant.** L'inspiration de référence est **Prie en chemin** (prieenchemin.org) — l'app jésuite qui mêle modernité, ouverture, joie, avec une palette de couleur vive mais essentielle et maîtrisée, et un layout qui respire.

Voix : directe, simple, fraternelle. Pas de jargon liturgique sans glose. Pas de tutoiement infantilisant ni de vouvoiement institutionnel — registre du "nous" communautaire.

Émotion visée : on entre dans l'app comme on entre dans une église ouverte le matin — lumière douce, calme, on est attendu sans être pris en charge.

## Anti-references

À ne PAS imiter — chacun est un piège réel pour notre domaine :

- **Sites paroissiaux WordPress 2010** (Foi & Vie, kt42, templates diocesains) : typographies pâles Arial/Georgia, photos d'église en flou gaussien, header bleu marine, carrousel d'événements en haut. Le piège le plus évident à éviter pour ne pas être confondu avec "encore un site de paroisse".
- **Apps SaaS modernes** (Linear, Notion, Vercel) : noir + violet, fonts mono, animations stagger sur scroll, glassmorphism décoratif. Le piège "on fait du Linear pour une paroisse" — trop froid, trop tech, hors-sujet pour la mission.
- **Sites diocesains institutionnels** (Conférence des évêques de France, sites de cathédrales) : grille rigide, palette beige/bordeaux poussiéreuse, typographie classique mais ennuyeuse, information dense sans hiérarchie. Le piège "institutionnel" — visiteur extérieur se sent face à une bureaucratie, pas une communauté.

## Design Principles

1. **Le quotidien d'abord.** Chaque écran sert d'abord le geste répété (horaire de messe, lecture du jour, prochaine annonce). L'esthétique est au service de l'usage, pas l'inverse. Si une fioriture rend plus difficile la lecture d'un horaire pour un paroissien de 75 ans, elle dégage.
2. **Hospitalité visuelle (75 ans ↔ 22 ans).** Une grand-mère et un étudiant doivent se sentir également chez eux. Pas de jargon tech, pas d'infantilisation, pas de "skip onboarding" agressif. Tailles tactiles généreuses, contrastes AAA, navigation prévisible.
3. **Sobriété célébrante.** On peut être beau sans être clinquant. Couleurs assumées mais retenues, motion intentionnel (jamais décoratif), typographie qui respire. Le sacré mérite du soin — niveau d'exécution = niveau d'attention.
4. **Beauté = évangélisation + ancrage local.** L'esthétique est une porte d'entrée pour le visiteur non-croyant. La première impression compte autant qu'un beau parvis d'église. Les 5 paroisses ont chacune leur géographie (Bethléem, Caissargues, Saint-Pierre, Saint-Césaire, Notre-Dame des Enfants) — le design doit donner un ancrage territorial reconnaissable, pas un générique-catho interchangeable.

## Accessibility & Inclusion

- **WCAG AAA** (cible). Contraste minimum 7:1 pour le texte normal, 4.5:1 pour le texte large. Aucune information portée par la couleur seule.
- **Taille de texte de base 16px**, ajustable dans les paramètres jusqu'à 22px. Hiérarchie typographique préservée à toutes les tailles.
- **Navigation clavier complète** avec outline visible. Aria-labels sur tous les boutons iconiques. Labels explicites sur tous les champs.
- **prefers-reduced-motion** : toute animation a un fallback crossfade ou instantané. La navbar WebGL (Liquid Glass) bascule sur un fallback CSS si le GPU est faible ou si l'utilisateur le demande.
- **Performance comme accessibilité** : cible Lighthouse 90+ sur mobile Android entrée de gamme. Une grand-mère sur un téléphone d'occasion ne doit pas attendre.
- **Lisibilité prioritaire** : line-length 65-75ch en français, leading ≥1.5, contraste body ≥7:1. Pas de gris clair "pour l'élégance" — le piège AAA classique.
- **Lecteur d'écran** : structure sémantique HTML5 stricte (`<main>`, `<nav>`, `<article>`, `<aside>`), landmarks ARIA, annonces des changements de paroisse via aria-live.
