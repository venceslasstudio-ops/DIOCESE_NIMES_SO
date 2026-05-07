# project-context.md — Paroisse Nîmes Sud-Ouest

## Contexte métier

### Qu'est-ce qu'un ensemble paroissial ?

Un ensemble paroissial regroupe plusieurs paroisses (communautés de fidèles catholiques attachées à une église) sous une même administration. L'ensemble Nîmes Sud-Ouest regroupe 5 paroisses qui partagent les mêmes prêtres mais ont chacune leur propre église, leurs propres horaires, et leurs propres activités.

### Hiérarchie ecclésiale

```
Diocèse de Nîmes (Mgr Nicolas Brouwet, évêque)
└── Doyenné de Nîmes
    ├── Ensemble Nîmes Grand Centre
    ├── Ensemble Nîmes Est
    └── Ensemble Nîmes Sud-Ouest ← CE PROJET
        ├── Bethléem (presbytère principal)
        ├── Notre-Dame des Enfants
        ├── Caissargues
        ├── Saint-Pierre
        └── Saint-Césaire
```

### Le site du diocèse

Le site nimes-catholique.fr est le portail central du diocèse de Nîmes. Il est sur WordPress, géré par l'agence Hybride Conseil. Notre webapp est un sous-projet qui hérite de la charte graphique et doit synchroniser son calendrier avec le WordPress central. Le domaine sera nimes-sud.catholique.fr (sous-domaine existant déjà référencé sur le site du diocèse).

## Glossaire paroissial

| Terme | Définition |
|-------|-----------|
| **Messe dominicale** | Messe du samedi soir ou du dimanche — obligation pour les catholiques pratiquants |
| **Messe en semaine** | Messe quotidienne, moins fréquentée, souvent en soirée |
| **Homélie** | Commentaire de l'évangile prononcé par le prêtre pendant la messe |
| **Liturgie** | Ensemble des prières et rites de la messe |
| **Temps liturgique** | Période de l'année qui détermine les couleurs et textes : Ordinaire (vert), Avent (violet), Noël (blanc), Carême (violet), Pâques (blanc), Pentecôte (rouge) |
| **Horaires été/hiver** | Les horaires de messe changent entre l'été et l'hiver (typiquement autour du changement d'heure) |
| **Adoration** | Temps de prière silencieuse devant le Saint-Sacrement exposé |
| **Confession** | Sacrement du pardon, avec un prêtre — souvent proposé avant certaines messes |
| **Chapelet** | Prière mariale récitée en groupe, avec un rosaire |
| **Intention de prière** | Demande de prière pour une personne ou une situation — peut être privée ou partagée |
| **Feuille paroissiale** | Document hebdomadaire distribué à la messe avec les annonces, horaires et intentions de la semaine |
| **EAP** | Équipe d'Animation Pastorale — laïcs qui aident à la gestion de la paroisse |
| **Catéchèse** | Enseignement de la foi catholique, souvent pour les enfants et les jeunes |
| **AELF** | Association Épiscopale Liturgique pour les pays Francophones — fournit les textes liturgiques du jour |
| **Sacrement** | Rite sacré catholique (baptême, confirmation, eucharistie, confession, mariage, ordination, sacrement des malades) |
| **Diacre permanent** | Ministre ordonné qui assiste le prêtre mais n'est pas prêtre — souvent marié |
| **EHPAD** | Établissement pour personnes âgées — la messe y est régulièrement célébrée |
| **Conférences Saint-Vincent** | Association caritative catholique d'entraide aux plus démunis |
| **Équipes Notre-Dame** | Mouvement de spiritualité conjugale pour les couples mariés |

## Personnel de l'ensemble

| Nom | Rôle | Particularité |
|-----|------|---------------|
| Père Nicolas Germain | Administrateur | Responsable principal des 5 paroisses |
| Père William-Marie Merchat | Prêtre référent | |
| Père Pierre Lombard | Prêtre auxiliaire | |
| Père André Brager | Prêtre auxiliaire | |
| Jean-Louis Seurot | Diacre permanent | Aussi membre de l'EAP |
| Isabelle Bouquignaud | EAP | |
| Betty Delichère | EAP | |
| Josette Diniakos | EAP | |
| Renée Martinez | EAP | |
| Monique Muller | EAP | |

## Contraintes opérationnelles

### Contributeurs

Les contributeurs sont des bénévoles et des prêtres. La plupart ne sont pas technophiles. L'interface CMS doit être intuitive au point qu'une personne qui sait utiliser un smartphone puisse publier une annonce sans formation approfondie. Les formations seront faites par Samy.

### Rythme de publication

- **Quotidien** : lectures du jour (automatique via AELF), saint du jour
- **Hebdomadaire** : feuille paroissiale (auto-générée), annonces de la semaine, homélie du dimanche
- **Ponctuel** : événements spéciaux, avis de décès/mariage/baptême, missions de bénévolat
- **Saisonnier** : changement des horaires été/hiver, programmes de Carême/Avent

### Modération

La modération des commentaires et la vérification des comptes sont faites par des bénévoles via un dashboard dédié dans Payload. Le volume attendu est faible au démarrage. Un filtre automatique de mots bloque les contenus inappropriés avant publication.

### Veille obsèques

Le numéro d'urgence obsèques pour les 5 paroisses est le 06 08 93 81 07. Ce numéro doit être facilement accessible sur le site (dans les paramètres de chaque paroisse et dans la section "Besoin d'aide").

## Intégrations existantes

| Service | URL | Usage actuel | Intégration prévue |
|---------|-----|-------------|-------------------|
| nimes-catholique.fr | nimes-catholique.fr | Page ensemble paroissial | Sync calendrier, liens croisés |
| messes.info | messes.info/horaires/nimes%20sud%20ouest | Horaires de messe référencés | Source secondaire de vérification |
| AELF | aelf.org/office-messe | Lien depuis le site du diocèse | API directe pour lectures + saint du jour |
| Flickr diocèse | flickr.com/photos/122367597@N08 | Photothèque diocésaine | Liens éventuels |
| donnons-gard-catholique.fr | donnons-gard-catholique.fr | Plateforme de dons du diocèse | Liens de redirection |
| Mailjet | Via le site du diocèse | Newsletter diocésaine | Notre propre newsletter via Resend |

## Règles métier importantes

1. **Un événement peut appartenir à plusieurs paroisses** — une messe chrismale concerne tout l'ensemble
2. **Les horaires de messe changent 2 fois par an** — le CMS doit gérer horaires_ete et horaires_hiver
3. **Le 1er vendredi du mois** — messe spéciale Sacré-Cœur à Notre-Dame des Enfants pour les "Blessés de la vie"
4. **L'adoration et la confession** ont des horaires fixes (vendredi 17h30-18h30 à NDE) mais peuvent avoir des sessions extraordinaires
5. **La feuille paroissiale** doit pouvoir être générée pour une paroisse spécifique ou pour l'ensemble
6. **Les prêtres sont partagés** entre les 5 paroisses — un prêtre peut publier pour n'importe laquelle
7. **Le chapelet** a des horaires différents selon les paroisses (mercredi NDE 15h30, mercredi Bethléem 17h30, jeudi Caissargues 16h30)
8. **Les couleurs liturgiques** doivent être correctes — suivre le calendrier liturgique officiel (AELF)
