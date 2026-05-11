import type { Metadata } from 'next'

import { NewsletterForm } from './newsletter-form'

export const metadata: Metadata = {
  title: 'Newsletter — Paroisse Nîmes Sud-Ouest',
  description:
    'Reste informé des actualités des 5 paroisses de Nîmes Sud-Ouest. Inscris-toi gratuitement à notre newsletter hebdomadaire.',
  openGraph: {
    title: 'Newsletter — Paroisse Nîmes Sud-Ouest',
    description:
      'Actualités, événements et vie paroissiale livrés chaque semaine dans ta boîte mail.',
    type: 'website',
  },
}

export default function NewsletterPage() {
  return (
    <main className="mx-auto max-w-xl px-4 py-10">
      <h1 className="font-display text-3xl font-bold text-stone-900 dark:text-stone-50 mb-3">
        La newsletter paroissiale
      </h1>

      <p className="text-stone-600 dark:text-stone-400 mb-6 leading-relaxed">
        Chaque semaine, reçois les nouvelles des 5 paroisses de Nîmes Sud-Ouest directement dans ta
        boîte mail — sans avoir besoin de créer un compte.
      </p>

      <ul className="mb-8 space-y-2 text-stone-600 dark:text-stone-400 text-sm">
        <li className="flex items-center gap-2">
          <span aria-hidden="true">📅</span>
          <span>Événements et messes à ne pas manquer</span>
        </li>
        <li className="flex items-center gap-2">
          <span aria-hidden="true">📖</span>
          <span>Homélies et réflexions spirituelles</span>
        </li>
        <li className="flex items-center gap-2">
          <span aria-hidden="true">🤝</span>
          <span>Missions de bénévolat et vie communautaire</span>
        </li>
      </ul>

      <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-6 shadow-sm">
        <NewsletterForm source="page newsletter" />
      </div>

      <p className="mt-4 text-center text-xs text-stone-500 dark:text-stone-500">
        Inscription gratuite · Désabonnement en un clic · Aucune publicité
      </p>
    </main>
  )
}
