# Audit personas — refonte Ollio v2 (2026-06-11)

Trois sous-agents personas ont testé l'app en conditions réelles (captures Playwright mobile
390×844, lecture des PNG, jugement à travers leur persona), après la bascule sur le design
system Ollio v2 (crème/marine/aurora, top bar diocèse, tab bar iOS).

| Persona              | Profil                                            | Usage testé                                                           |
| -------------------- | ------------------------------------------------- | --------------------------------------------------------------------- |
| Marie-Claude, 72 ans | Paroissienne Bethléem, lit à bras tendu, peu tech | Horaires, lectures, vie paroisse, calendrier, réglages texte          |
| Théo, 24 ans         | Étudiant, standards apps natives 2026             | Communauté, groupes, bénévolat, annonces, messagerie, recherche, dons |
| Karim, 41 ans        | Visiteur en deuil, premier contact en 20 ans      | Parcours obsèques, paroisses, recherche, équipe                       |

## Findings → résolution

### P0 (tous corrigés)

| #   | Finding                                                                                                                      | Résolution                                                                                                                                                                                                             |
| --- | ---------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Heure de messe fausse de 2 h** (« Samedi 16h30 » au lieu de 18h30, idem 8 h vs 10 h à Saint-Pierre) — Marie-Claude + Karim | Bug d'offset dans `get-next-mass.ts` : `toISOString()` (horloge UTC) re-étiqueté `+02:00` décalait l'instant. Projection murale Paris avant estampillage. L'assertion du test unitaire verrouillait le bug : corrigée. |
| 2   | **Logo à cheval écrase les H1** sur 6 routes secondaires — Théo                                                              | Pattern iOS « large → inline » : logo débordant réservé à l'accueil (le hero aurora l'absorbe), mode 38px intégré à la barre ailleurs.                                                                                 |
| 3   | **Recherche « obsèques » ne retourne rien** + bannière « mode dégradé » anxiogène — Karim                                    | Carte épinglée « En cas de décès » (numéro 24h/24) pour toute requête deuil (obsèques/décès/enterrement/funérailles/mort), indépendante de l'index. Bannière dégradé silencieuse côté visiteur.                        |
| 4   | **Aucune entrée « moments de vie » sur l'accueil**, urgence obsèques cachée dans le footer — Karim                           | Carte « Un baptême, un mariage, un décès ? » au-dessus de la vie de paroisse.                                                                                                                                          |
| 5   | **Démarches absent de toute navigation** — Karim                                                                             | Entrée Démarches ajoutée au hub Communauté et à la nav desktop de la top bar.                                                                                                                                          |
| 6   | **Bénévolat : missions dupliquées + CTA verbeux** — Théo                                                                     | CTA raccourci « S'engager ». (Duplication = données de seed, hors UI.)                                                                                                                                                 |

### P1 (corrigés)

- Bandeau « paroisse en cours d'enrichissement… paroisse pilote » → « Cette page sera bientôt
  complétée. Les horaires des messes ci-dessous sont à jour. », plus de détournement vers NDE
  (Marie-Claude, Karim).
- Onglets « Commu. » / « Notifs » → « Communauté » / « Alertes » (Marie-Claude).
- Obsèques en dernière position de /demarches → bloc « En cas de décès » épinglé en tête (Karim).
- Tutoiement sur le parcours deuil → vouvoiement systématique veille-obsèques + démarches (Karim).
- Cards groupes « look placeholder » → monogramme assumé pleine couleur catégorie, dot
  non-labellisé retiré (Théo).
- Empty state recherche → chips de suggestions actionnables (Théo).
- Dates annonces « il y a 24 jours » → date absolue courte au-delà de 7 jours (Théo).

### P2 (corrigés)

- « dans 2 j 1 h » → « dans 2 jours » en toutes lettres (Marie-Claude).
- Intention du jour coupée en plein mot → troncature en fin de mot (Marie-Claude).
- « DIM.. 14 JUIN » (double point) → « dimanche 14 juin » (Marie-Claude).
- Filtres vie-paroisse coupés au bord (« Décès » invisible) → wrap sur 2 lignes (Marie-Claude).
- Rangées de chips scrollables sans affordance → fondu `.scroll-fade-x` (Théo).
- Dons : section « Missions en cours » vide masquée (Théo).

### Restant (non corrigé, assumé)

- **Réglage taille de texte derrière la connexion** (Marie-Claude P1) : demande une refonte du
  stockage des préférences invité (cookie sans compte). À traiter dans une itération dédiée.
- **Fiches paroisses sans adresse/téléphone** (Karim P1) : données absentes en DB (seed),
  pas un défaut d'UI. À remplir côté contenu Payload.
- **Panneau « DEV · Connexion rapide »** (Marie-Claude P1) : correctement conditionné
  (`ENABLE_DEV_AUTH && NODE_ENV !== 'production'`) — visible uniquement en dev.
- Communauté desktop en liste iOS étirée (Théo P1) : grille bento à explorer.
- Mention « réponse sous 24h » sur le formulaire équipe (Karim P2).

## Ce que les personas valident

- Le hero aurora de l'accueil (« distinctif, chaleureux, au niveau d'une app lifestyle moderne »).
- /prier (« pensé pour des yeux comme les miens » — 72 ans).
- /veille-obseques (« exactement la page dont j'avais besoin » — visiteur en deuil).
- La tab bar mobile (« propre, natif »), le système de couleurs par catégorie/paroisse.
- Vie de paroisse (« ton respectueux », consentement des familles).
