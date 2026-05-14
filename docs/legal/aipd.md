# Analyse d'impact relative à la protection des données (AIPD)

> Document produit par story 9.4

## Traitements concernés

- Intentions de prière (catégorie 9 : données religieuses sensibles)
- Messagerie privée (potentiellement religieuse selon contenu)

## Critères CNIL d'obligation AIPD

| Critère                              | Présent ? | Justification                      |
| ------------------------------------ | --------- | ---------------------------------- |
| Évaluation systématique              | Non       | Pas de scoring automatisé          |
| Traitement à grande échelle          | Non       | < 10 000 utilisateurs visés        |
| Données sensibles (art. 9)           | **Oui**   | Intentions de prière = religieuses |
| Données infrajudiciaires             | Non       | —                                  |
| Surveillance systématique            | Non       | Pas de tracking comportemental     |
| Données vulnérables                  | **Oui**   | Mineurs potentiels via catéchisme  |
| Données innovantes (biométrie, etc.) | Non       | —                                  |
| Géolocalisation précise              | Non       | —                                  |
| Données génétiques                   | Non       | —                                  |
| Cross-border massif                  | Non       | Hébergement UE exclusivement       |

**Résultat** : 2/9 critères présents (données sensibles, personnes vulnérables) → **AIPD recommandée**.

## Risques identifiés

| Risque                             | Niveau | Mesures existantes                     | Résidu      |
| ---------------------------------- | ------ | -------------------------------------- | ----------- |
| Accès illégitime intentions prière | Moyen  | RLS Supabase, auth JWT                 | Faible      |
| Divulgation messagerie privée      | Moyen  | RLS Supabase, encryption TLS transit   | Faible      |
| Ré-identification analytics        | Faible | Plausible cookie-less, IP non stockée  | Négligeable |
| Fuite credentials / secrets        | Moyen  | Rotation secrets, audit logs, gitleaks | Faible      |

## Conclusion

- Poursuite du traitement **validée**.
- AIPD à revoir **tous les 2 ans** ou à chaque évolution majeure.
- Date de révision prévue : **2028-05-13**.
