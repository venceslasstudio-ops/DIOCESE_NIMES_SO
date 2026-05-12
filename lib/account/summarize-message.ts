/**
 * Compromis RGPD pour les messages reçus dans l'export :
 * - On inclut les messages envoyés par le user en clair.
 * - Pour les messages reçus : résumé 200 caractères + initiales expéditeur,
 *   sauf si l'expéditeur a profileVisibility !== 'private'.
 *
 * Voir ADR-024 pour la justification complète.
 */
export function summarizeMessage(
  content: string,
  senderName: string,
  senderVisibility: string,
): { type: 'full' | 'summary'; content: string; senderDisplay: string } {
  const senderDisplay = senderName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .toUpperCase()

  if (senderVisibility !== 'private') {
    return { type: 'full', content, senderDisplay: senderName }
  }

  const maxSummary = 200
  const summary = content.length > maxSummary ? content.slice(0, maxSummary) + '…' : content

  return { type: 'summary', content: summary, senderDisplay }
}
