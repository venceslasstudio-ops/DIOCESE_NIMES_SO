import type { ParoisseSlug } from '../../../lib/feed/params-homelies'

interface Props {
  paroisse?: ParoisseSlug
  pretre?: string
}

export function EmptyFeed({ paroisse, pretre }: Props) {
  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center rounded-lg border border-dashed p-8 text-center animate-in fade-in-50">
      <h2 className="mb-2 text-xl font-semibold">Aucune homélie trouvée</h2>
      <p className="text-muted-foreground max-w-md">
        Il n&apos;y a actuellement aucune homélie correspondant à vos critères de recherche.
      </p>
    </div>
  )
}
