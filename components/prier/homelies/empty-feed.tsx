import type { ParoisseSlug } from '../../../lib/feed/params-homelies'

interface Props {
  paroisse?: ParoisseSlug
  pretre?: string
}

export function EmptyFeed({ paroisse, pretre }: Props) {
  const message =
    paroisse || pretre
      ? `Il n'y a actuellement aucune homélie pour ${[
          pretre && `le prêtre ${pretre}`,
          paroisse && paroisse !== 'toutes' && `la paroisse ${paroisse}`,
        ]
          .filter(Boolean)
          .join(' et ')}.`
      : "Il n'y a actuellement aucune homélie correspondant à vos critères de recherche."

  return (
    <div className="animate-in fade-in-50 flex min-h-[40vh] flex-col items-center justify-center rounded-lg border border-dashed p-8 text-center">
      <h2 className="mb-2 text-xl font-semibold">Aucune homélie trouvée</h2>
      <p className="text-muted-foreground max-w-md">{message}</p>
    </div>
  )
}
