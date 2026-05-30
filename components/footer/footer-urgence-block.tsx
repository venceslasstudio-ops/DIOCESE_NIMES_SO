import Link from 'next/link'

import { getVeilleObsequesContact } from '../../lib/veille-obseques/get-contact'

export async function FooterUrgenceBlock() {
  const contact = await getVeilleObsequesContact()

  return (
    <div
      className="w-full rounded-xl border px-4 py-3 text-center"
      aria-label="Numéro de veille obsèques accessible 24 heures sur 24"
      style={{
        background: 'color-mix(in srgb, var(--c-or) 8%, var(--c-bg))',
        borderColor: 'color-mix(in srgb, var(--c-or) 30%, transparent)',
      }}
    >
      <p className="text-sm font-medium" style={{ color: 'var(--c-text)' }}>
        Urgence obsèques, un prêtre vous répond 24 h / 24
        <a
          href={`tel:${contact.phoneE164}`}
          aria-label={`Appeler la ligne d'urgence obsèques au ${contact.phoneDisplay.replace(/0/g, 'zéro ').replace(/1/g, 'un ').replace(/2/g, 'deux ').replace(/3/g, 'trois ').replace(/4/g, 'quatre ').replace(/5/g, 'cinq ').replace(/6/g, 'six ').replace(/7/g, 'sept ').replace(/8/g, 'huit ').replace(/9/g, 'neuf ').trim()}, disponible vingt-quatre heures sur vingt-quatre`}
          data-plausible-event-name="obseques-tel-click"
          className="ml-2 inline-flex items-center gap-1 rounded-full px-3 py-1 text-sm font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
          style={{
            background: 'var(--c-primary)',
            color: 'var(--c-neutral-50)',
          }}
        >
          {contact.phoneDisplay}
        </a>
      </p>
      <p className="mt-1 text-xs" style={{ color: 'var(--c-text-muted)' }}>
        <Link
          href="/veille-obseques"
          className="underline-offset-2 hover:underline"
          style={{ color: 'var(--c-text-muted)' }}
        >
          En savoir plus sur la veille obsèques
        </Link>
      </p>
    </div>
  )
}
