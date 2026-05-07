import { notFound } from 'next/navigation'

const PAROISSES = new Map([
  ['bethleem', 'Bethléem'],
  ['notre-dame-des-enfants', 'Notre-Dame des Enfants'],
  ['caissargues', 'Caissargues'],
  ['saint-pierre', 'Saint-Pierre'],
  ['saint-cesaire', 'Saint-Césaire'],
])

interface Props {
  params: Promise<{ slug: string }>
}

export default async function ParoisseSlugPage({ params }: Props) {
  const { slug } = await params
  const label = PAROISSES.get(slug)
  if (!label) {
    notFound()
  }
  // Placeholder — contenu paroisse implémenté dans une story ultérieure
  return (
    <section className="flex min-h-screen flex-col items-center justify-center gap-4 p-8 text-center">
      <h1 className="font-display text-3xl font-semibold">{label}</h1>
      <p className="text-muted-foreground">Contenu à venir</p>
    </section>
  )
}
