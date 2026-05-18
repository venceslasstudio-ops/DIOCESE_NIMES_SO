import { type Metadata } from 'next'
import IntentionsFeed from '@/components/prier/intentions-feed'
import { IntentionForm } from '@/components/prier/intention-form'
import { Suspense } from 'react'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Intentions de prière — Nîmes Sud-Ouest',
  description:
    'Déposez votre intention de prière et priez avec la communauté des paroisses de Nîmes Sud-Ouest.',
}

export const revalidate = 60

export default function IntentionsPage() {
  return (
    <div className="container mx-auto max-w-3xl px-4 py-8">
      <header className="mb-8">
        <h1 className="text-foreground mb-4 font-serif text-3xl font-bold tracking-tight md:text-4xl">
          Intentions de prière
        </h1>
        <p className="text-muted-foreground text-lg leading-relaxed">
          « Demandez, on vous donnera ; cherchez, vous trouverez ; frappez, on vous ouvrira. » (Mt
          7, 7)
          <br />
          Confiez vos joies, vos peines et vos espérances à la prière de notre communauté.
        </p>
      </header>

      <IntentionForm />

      <section>
        <h2 className="text-foreground mb-6 font-serif text-2xl font-semibold">
          Intentions de la communauté
        </h2>
        <Suspense
          fallback={
            <div className="text-muted-foreground animate-pulse py-8 text-center">
              Chargement des intentions...
            </div>
          }
        >
          <IntentionsFeed />
        </Suspense>
      </section>
    </div>
  )
}
