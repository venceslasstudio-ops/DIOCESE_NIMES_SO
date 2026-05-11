# NOTICE — Sources et licences des images d'avatars saints

Toutes les images de ce dossier (`/public/avatars/saints/`) sont des illustrations de saints du **domaine public** ou sous licence **Creative Commons** compatible avec une réutilisation commerciale et non commerciale.

Ce projet respecte scrupuleusement les obligations de licence et crédite chaque source.

---

## Récapitulatif par saint

| Fichier                             | Saint                        | Source Wikimedia Commons                                                           | Licence      |
| ----------------------------------- | ---------------------------- | ---------------------------------------------------------------------------------- | ------------ |
| `notre-dame-du-mont-carmel.webp`    | Notre-Dame du Mont-Carmel    | <https://commons.wikimedia.org/wiki/Category:Our_Lady_of_Mount_Carmel>             | PD           |
| `notre-dame-des-sept-douleurs.webp` | Notre-Dame des Sept Douleurs | <https://commons.wikimedia.org/wiki/Category:Our_Lady_of_Sorrows>                  | PD           |
| `notre-dame-de-lourdes.webp`        | Notre-Dame de Lourdes        | <https://commons.wikimedia.org/wiki/Category:Our_Lady_of_Lourdes>                  | PD           |
| `saint-paul.webp`                   | Saint Paul                   | <https://commons.wikimedia.org/wiki/Category:Saint_Paul>                           | PD           |
| `saint-jean.webp`                   | Saint Jean l'Évangéliste     | <https://commons.wikimedia.org/wiki/Category:Saint_John_the_Evangelist>            | PD           |
| `sainte-marie-madeleine.webp`       | Sainte Marie-Madeleine       | <https://commons.wikimedia.org/wiki/Category:Mary_Magdalene>                       | PD           |
| `saint-etienne.webp`                | Saint Étienne                | <https://commons.wikimedia.org/wiki/Category:Saint_Stephen>                        | PD           |
| `sainte-cecile.webp`                | Sainte Cécile                | <https://commons.wikimedia.org/wiki/Category:Saint_Cecilia>                        | PD           |
| `sainte-lucie.webp`                 | Sainte Lucie                 | <https://commons.wikimedia.org/wiki/Category:Saint_Lucy>                           | PD           |
| `saint-francois-dassise.webp`       | Saint François d'Assise      | <https://commons.wikimedia.org/wiki/Category:Francis_of_Assisi>                    | PD           |
| `sainte-claire-dassise.webp`        | Sainte Claire d'Assise       | <https://commons.wikimedia.org/wiki/Category:Clare_of_Assisi>                      | PD           |
| `sainte-edith-stein.webp`           | Sainte Edith Stein           | <https://commons.wikimedia.org/wiki/Category:Edith_Stein>                          | PD           |
| `saint-jean-paul-ii.webp`           | Saint Jean-Paul II           | <https://commons.wikimedia.org/wiki/Category:John_Paul_II>                         | CC-BY-SA-4.0 |
| `saint-francois-de-sales.webp`      | Saint François de Sales      | <https://commons.wikimedia.org/wiki/Category:Francis_de_Sales>                     | PD           |
| `saint-augustin.webp`               | Saint Augustin               | <https://commons.wikimedia.org/wiki/Category:Augustine_of_Hippo>                   | PD           |
| `saint-louis-martin.webp`           | Saint Louis Martin           | <https://commons.wikimedia.org/wiki/Category:Louis_Martin_and_Azelie-Marie_Martin> | CC-BY-SA-4.0 |
| `saint-joachim.webp`                | Saint Joachim                | <https://commons.wikimedia.org/wiki/Category:Saint_Joachim>                        | PD           |
| `sainte-anne.webp`                  | Sainte Anne                  | <https://commons.wikimedia.org/wiki/Category:Saint_Ann>                            | PD           |
| `bienheureux-carlo-acutis.webp`     | Bienheureux Carlo Acutis     | <https://commons.wikimedia.org/wiki/Category:Carlo_Acutis>                         | CC-BY-SA-4.0 |
| `sainte-maria-goretti.webp`         | Sainte Maria Goretti         | <https://commons.wikimedia.org/wiki/Category:Maria_Goretti>                        | CC-BY-SA-4.0 |
| `saint-dominique-savio.webp`        | Saint Dominique Savio        | <https://commons.wikimedia.org/wiki/Category:Dominic_Savio>                        | PD           |
| `saint-francois-xavier.webp`        | Saint François-Xavier        | <https://commons.wikimedia.org/wiki/Category:Francis_Xavier>                       | PD           |
| `sainte-therese-de-lisieux.webp`    | Sainte Thérèse de Lisieux    | <https://commons.wikimedia.org/wiki/Category:Thérèse_of_Lisieux>                   | PD           |
| `sainte-mere-teresa.webp`           | Sainte Mère Teresa           | <https://commons.wikimedia.org/wiki/Category:Mother_Teresa>                        | CC-BY-SA-4.0 |
| `sainte-catherine-de-sienne.webp`   | Sainte Catherine de Sienne   | <https://commons.wikimedia.org/wiki/Category:Catherine_of_Siena>                   | PD           |
| `saint-jean-de-la-croix.webp`       | Saint Jean de la Croix       | <https://commons.wikimedia.org/wiki/Category:John_of_the_Cross>                    | PD           |
| `sainte-hildegarde-de-bingen.webp`  | Sainte Hildegarde de Bingen  | <https://commons.wikimedia.org/wiki/Category:Hildegard_of_Bingen>                  | PD           |
| `notre-dame-de-bethleem.webp`       | Notre-Dame de Bethléem       | <https://commons.wikimedia.org/wiki/Category:Madonna_and_Child>                    | PD           |
| `notre-dame-des-enfants.webp`       | Notre-Dame des Enfants       | <https://commons.wikimedia.org/wiki/Category:Notre_Dame_des_Enfants>               | PD           |
| `saint-joseph.webp`                 | Saint Joseph                 | <https://commons.wikimedia.org/wiki/Category:Saint_Joseph>                         | PD           |
| `saint-pierre.webp`                 | Saint Pierre                 | <https://commons.wikimedia.org/wiki/Category:Saint_Peter>                          | PD           |
| `saint-cesaire-darles.webp`         | Saint Césaire d'Arles        | <https://commons.wikimedia.org/wiki/Category:Caesarius_of_Arles>                   | PD           |

## Abréviations de licence

- **PD** — Domaine public (œuvre antérieure à 1900 ou explicite CC0)
- **CC-BY-SA-4.0** — Creative Commons Attribution-ShareAlike 4.0 International

## Processus de mise à jour

Pour ajouter ou remplacer une image :

1. Sourcer sur Wikimedia Commons avec filtre licence ≤ CC-BY-SA-4.0
2. Placer le fichier source dans `_inbox/saints/{slug}.png` (ou `.jpg`)
3. Exécuter `npx tsx scripts/avatars/optimize-saints.ts`
4. Mettre à jour ce NOTICE.md
5. Vérifier que `lib/avatars/saints-catalog.ts` reflète la source exacte

## Contact

Pour toute question relative aux droits d'une image : contactez l'équipe technique de la plateforme.
