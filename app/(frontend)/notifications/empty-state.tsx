/**
 * Empty state pour la page /notifications.
 */
export function NotificationsEmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="mb-4 text-4xl" role="img" aria-label="Colombe">
        🕊️
      </div>
      <p className="text-lg text-[var(--color-text-primary)]/80">
        Aucune notification pour le moment
      </p>
      <p className="mt-2 text-sm text-[var(--color-text-primary)]/60">
        Vous recevrez des alertes pour les annonces, événements et messages de votre paroisse.
      </p>
    </div>
  )
}
