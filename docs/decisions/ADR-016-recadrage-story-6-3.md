# ADR-016 : Re-cadrage de la story 6.3

## Contexte

La story 6.3 de la planification initiale Epic 6 visait : **« Paramètres notifications (granularité par type) »**.

Cette fonctionnalité a été **entièrement couverte par la story 5.4** (préférences granulaires push/email/in-app/quietHours/byParoisse), livrée sous `/parametres/notifications`.

## Décision

Pour préserver la numérotation des stories et finaliser l'expérience utilisateur, la story 6.3 est **re-cadrée** comme le **hub central `/parametres`** qui orchestre toutes les sous-pages d'Epic 6 :

- `/parametres/profil`
- `/parametres/notifications`
- `/parametres/apparence`
- `/parametres/calendriers`
- `/parametres/confidentialite`
- `/parametres/compte`

## Conséquences

- Le stub minimal `app/(frontend)/parametres/page.tsx` est entièrement remplacé.
- Des composants partagés (`<SettingsShell>`, `<SettingsSectionCard>`, `<AccountCard>`, `<StateBadge>`) sont livrés comme base pour les stories 6.4–6.7.
- Le fichier `epics.md` est mis à jour pour refléter ce re-cadrage.

## Date

2026-05-11
