import { HandHeart } from 'lucide-react'

export function EmptyBenevolat() {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <HandHeart className="text-muted-foreground mb-4 h-16 w-16" />
      <h3 className="text-foreground mb-2 text-xl font-semibold">
        Aucune mission disponible
      </h3>
      <p className="text-muted-foreground max-w-md">
        Il n&apos;y a pas de mission de bénévolat ouverte pour le moment. Revenez bientôt ou contactez votre paroisse pour proposer votre aide.
      </p>
    </div>
  )
}
