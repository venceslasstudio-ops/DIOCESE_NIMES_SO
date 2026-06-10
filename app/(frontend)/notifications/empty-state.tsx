import { EmptyBrandState } from '@/components/ui/empty-brand-state'

/**
 * Empty state pour la page /notifications — spec DESIGN.md via EmptyBrandState.
 */
export function NotificationsEmptyState() {
  return (
    <EmptyBrandState
      title="Aucune notification pour le moment"
      description="Vous recevrez des alertes pour les annonces, événements et messages de votre paroisse."
      ctaLabel="Gérer mes notifications"
      ctaHref="/parametres/notifications"
    />
  )
}
