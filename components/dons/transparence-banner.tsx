import { Church, CreditCard, Receipt } from 'lucide-react'

const ITEMS = [
  {
    icon: Church,
    text: '100 % de votre don au denier soutient les prêtres et la mission diocésaine',
  },
  {
    icon: CreditCard,
    text: 'Aucun frais bancaire prélevé sur les dons en ligne via le diocèse',
  },
  {
    icon: Receipt,
    text: 'Reçu fiscal délivré automatiquement',
  },
]

export function TransparenceBanner() {
  return (
    <section
      aria-labelledby="transparence-heading"
      className="rounded-xl border border-[var(--color-primary)]/20 bg-[var(--color-primary)]/5 px-5 py-5 md:px-8 md:py-6"
    >
      <h2 id="transparence-heading" className="sr-only">
        Transparence financière
      </h2>
      <ul className="grid gap-4 sm:grid-cols-3">
        {ITEMS.map((item) => (
          <li key={item.text} className="flex items-start gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary)]/15 text-[var(--color-primary)]">
              <item.icon className="h-4 w-4" aria-hidden="true" />
            </div>
            <p className="text-sm leading-snug text-[var(--color-text-primary)]/85">{item.text}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}
