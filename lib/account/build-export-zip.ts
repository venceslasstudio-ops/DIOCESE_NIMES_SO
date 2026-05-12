import type { CollectedUserData } from './collect-user-data'

/**
 * README.txt template intégré dans l'export RGPD.
 */
export function buildReadme(userId: string, timestamp: string): string {
  return `Export de données personnelles — Paroisse Nîmes Sud-Ouest
=========================================================
User ID     : ${userId}
Généré le   : ${timestamp}
Format      : JSON structuré (article 20 RGPD)
Validité    : 7 jours

CONTENU
-------
README.txt              Ce fichier
profile.json            Profil utilisateur (données personnelles)
annonces/               Annonces créées par vous
commentaires/           Commentaires sur les annonces
reactions/              Réactions emoji
messages/               Messages privés (sent + received)
medias/                 Photo de profil (si présente)
preferences.json        Préférences (notifications, apparence, confidentialité)
consents.json           Consentements CGU/Confidentialité
notifications.json      Notifications reçues (30 derniers jours)
audit-log.json          Journal d'audit
inscriptions.json       Inscriptions aux événements
missions.json           Missions de bénévolat
intentions.json         Intentions de prière
blocked-users.json      Utilisateurs bloqués
calendar-tokens.json    Tokens calendrier (sans valeur secrète)

NOTE SUR LES MESSAGES REÇUS
-----------------------------
Pour respecter la vie privée des autres participants, les messages que vous
avez reçus sont résumés (200 caractères max) avec les initiales de
l'expéditeur, sauf si cet utilisateur a rendu son profil public.
Les messages que VOUS avez envoyés sont inclus en intégralité.

POURQUOI CERTAINES DONNÉES SONT ANONYMISÉES ?
----------------------------------------------
Les contributions publiques (annonces, commentaires validés) restent visibles
sur le site sous un pseudonyme générique, afin de préserver l'historique
communautaire tout en supprimant toute identification personnelle.

RÉINGÉSTION / SUPPRESSION DE CET EXPORT
----------------------------------------
Si vous souhaitez que cet export soit supprimé de nos serveurs, il suffit
d'attendre 7 jours (expiration automatique) ou de contacter l'administrateur.
Ce fichier ZIP est stocké dans un bucket privé ; seul vous pouvez le
télécharger via le lien signé temporaire.

Contact : contact@nimes-sud.catholique.fr
`
}

/**
 * Construit la structure d'export (fichiers JSON) sous forme d'objet.
 * L'archivage ZIP proprement dit est délégué à l'appelant (cron ou API)
 * car `archiver` n'est pas compatible Cloudflare Workers natif.
 *
 * Retourne un mapping filename → Buffer|string pour upload direct.
 */
export function buildExportFiles(userId: string, data: CollectedUserData): Map<string, string> {
  const ts = new Date().toISOString()
  const files = new Map<string, string>()

  files.set('README.txt', buildReadme(userId, ts))
  files.set('profile.json', JSON.stringify(data.profile, null, 2))
  files.set('preferences.json', JSON.stringify(data.preferences, null, 2))
  files.set('consents.json', JSON.stringify(data.consents, null, 2))
  files.set('notifications.json', JSON.stringify(data.notifications, null, 2))
  files.set('audit-log.json', JSON.stringify(data.auditLogs, null, 2))
  files.set('inscriptions.json', JSON.stringify(data.inscriptions, null, 2))
  files.set('missions.json', JSON.stringify(data.missions, null, 2))
  files.set('intentions.json', JSON.stringify(data.intentions, null, 2))
  files.set('reactions.json', JSON.stringify(data.reactions, null, 2))
  files.set('blocked-users.json', JSON.stringify(data.blockedUsers, null, 2))
  files.set('calendar-tokens.json', JSON.stringify(data.calendarTokens, null, 2))

  // Annonces
  for (const [i, annonce] of data.annonces.entries()) {
    const rawId = (annonce as Record<string, string | number | null | undefined>).id
    const annonceId =
      typeof rawId === 'string' || typeof rawId === 'number' ? String(rawId) : String(i)
    files.set(`annonces/${annonceId}.json`, JSON.stringify(annonce, null, 2))
  }

  // Commentaires
  for (const [i, c] of data.commentaires.entries()) {
    const rawId = (c as Record<string, string | number | null | undefined>).id
    const commentId =
      typeof rawId === 'string' || typeof rawId === 'number' ? String(rawId) : String(i)
    files.set(`commentaires/${commentId}.json`, JSON.stringify(c, null, 2))
  }

  // Messages (thread-based)
  const messagesByThread = new Map<string, unknown[]>()
  for (const m of data.messages) {
    const rawThreadId = (m as Record<string, string | number | null | undefined>).threadId
    const threadId =
      typeof rawThreadId === 'string' || typeof rawThreadId === 'number'
        ? String(rawThreadId)
        : 'unknown'
    if (!messagesByThread.has(threadId)) messagesByThread.set(threadId, [])
    messagesByThread.get(threadId)?.push(m)
  }
  for (const [threadId, msgs] of messagesByThread) {
    files.set(`messages/thread-${threadId}.json`, JSON.stringify(msgs, null, 2))
  }

  return files
}
