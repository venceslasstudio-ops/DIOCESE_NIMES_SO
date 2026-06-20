import { EmptyBrandState } from '@/components/ui/empty-brand-state'

export function InboxEmpty() {
  return (
    <EmptyBrandState
      title="Aucun message pour l'instant"
      description="Contactez un paroissien depuis une petite annonce : la conversation apparaîtra ici."
      ctaLabel="Voir les petites annonces"
      ctaHref="/communaute/annonces"
    />
  )
}
