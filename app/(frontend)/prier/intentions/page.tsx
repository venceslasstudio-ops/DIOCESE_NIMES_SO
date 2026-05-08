import IntentionsFeed from '@/components/prier/intentions-feed'
import { IntentionForm } from '@/components/prier/intention-form'
import { Suspense } from 'react'

export const metadata = {
  title: 'Intentions de prière | Paroisse Nîmes Sud-Ouest',
  description: 'Confiez vos intentions de prière à la communauté paroissiale.',
}

export const revalidate = 60 // SSG/ISR revalidate 60s as per performance budget

export default function IntentionsPage() {
  return (
    <div className="container max-w-3xl mx-auto px-4 py-8">
      <header className="mb-8">
        <h1 className="text-3xl md:text-4xl font-bold tracking-tight mb-4 text-foreground font-serif">
          Intentions de prière
        </h1>
        <p className="text-lg text-muted-foreground leading-relaxed">
          « Demandez, on vous donnera ; cherchez, vous trouverez ; frappez, on vous ouvrira. » (Mt 7, 7)
          <br />
          Confiez vos joies, vos peines et vos espérances à la prière de notre communauté.
        </p>
      </header>

      <IntentionForm />

      <section>
        <h2 className="text-2xl font-semibold mb-6 text-foreground font-serif">
          Intentions de la communauté
        </h2>
        <Suspense fallback={<div className="py-8 text-center text-muted-foreground animate-pulse">Chargement des intentions...</div>}>
          <IntentionsFeed />
        </Suspense>
      </section>
    </div>
  )
}
