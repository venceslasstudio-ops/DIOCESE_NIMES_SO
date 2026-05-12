# Guide du modérateur

> Ce guide est à destination des bénévoles modérateurs. Ton accessible, pas de jargon technique.

## Comment traiter un signalement spam

1. Va sur `/admin/moderation` — l'onglet **Signalements** s'ouvre par défaut.
2. Cherche le ticket avec le motif "Spam".
3. Clique sur **"Prendre en charge"** pour le réserver (évite le doublon avec un autre modérateur).
4. Lis le contenu signalé (clique sur l'ID de la cible).
5. Si c'est bien du spam → **"Résoudre"** puis choisis l'action "Supprimer le contenu".
6. Si ce n'est pas du spam → **"Rejeter"** et explique brièvement pourquoi.

## Comment évaluer un commentaire borderline

Un commentaire peut être déplaisant sans être répréhensible. Avant de supprimer, pose-toi ces questions :

- Est-ce une **attaque personnelle** ? → Supprime.
- Est-ce un **désaccord theologique** respectueux ? → Garde.
- Est-ce du **trolling** évident ? → Supprime + avertissement.
- Est-ce un **faux profil** ? → Signale comme "Faux profil" et vérifie le compte.

## Quand suspendre vs avertir vs supprimer

| Situation             | Action recommandée                         |
| --------------------- | ------------------------------------------ |
| 1er dépassement léger | Avertissement                              |
| Spam répété           | Suppression + avertissement                |
| Harcèlement           | Suspension 24h                             |
| Compte faux / bot     | Suspension permanente                      |
| Contenu illégal       | Suppression immédiate + alerte super-admin |

## Politique anti-doublons

- Un même contenu signalé 5 fois = **prioritaire** (apparaît en haut de la liste).
- Si quelqu'un d'autre a déjà pris le ticket, laisse-le faire.
- Si un ticket traîne depuis > 7 jours sans action → relance le super-admin.

## Astuces UX

- Les compteurs rouges en haut des onglets te disent s'il reste du travail.
- La page se rafraîchit toutes les 60 secondes — pas besoin de faire F5.
- Tu peux utiliser les filtres pour ne voir que les tickets "En attente".
- Le bouton "Rejeter" envoie une notification au signaleur pour le tenir informé.

## Comment vérifier un compte utilisateur

1. Va sur `/admin/moderation` — clique sur l'onglet **Comptes à vérifier**.
2. Lis la demande : paroisse fréquentée, nom complet, et optionnellement « comment on me connaît ».
3. Clique sur **Prendre en charge** pour réserver la demande (évite le doublon).
4. Si tu reconnais la personne ou que les infos sont cohérentes → **Accepter** (1 clic, le compte est immédiatement activé).
5. Si tu as un doute → **Refuser** avec un motif clair et constructif (ex. : « merci de préciser ton nom complet »).
6. Préfère accepter si le doute est léger — le blocage et la suspension restent disponibles si problème par la suite.

### Rappels importants

- Un modérateur **ne peut pas accepter sa propre demande** (système anti-self-verify).
- Un refus déclenche un cooldown de 48 h avant nouvelle demande.
- 2 refus consécutifs → cooldown 14 jours.
- 5 refus cumulés → blocage permanent + alerte super-admin.

## Besoin d'aide ?

Contacte le super-admin via le canal interne si :

- Tu n'es pas sûr de toi sur un cas complexe.
- Un utilisateur conteste ta décision avec des arguments sérieux.
- Tu observes une vague de signalements inhabituelle (possible attaque coordonnée).
