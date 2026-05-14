import Link from 'next/link'

import { getVeilleObsequesContact } from '../../lib/veille-obseques/get-contact'

export async function FooterUrgenceBlock() {
  const contact = await getVeilleObsequesContact()

  return (
    <div
      className="w-full rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-center"
      aria-label="Numéro de veille obsèques accessible 24 heures sur 24"
    >
      <p className="text-sm font-medium text-stone-800">
        Urgence obsèques — un prêtre vous répond 24h/24 :
        <a
          href={`tel:${contact.phoneE164}`}
          aria-label={`Appeler la ligne d'urgence obsèques au ${contact.phoneDisplay.replace(/0/g, 'zéro ').replace(/1/g, 'un ').replace(/2/g, 'deux ').replace(/3/g, 'trois ').replace(/4/g, 'quatre ').replace(/5/g, 'cinq ').replace(/6/g, 'six ').replace(/7/g, 'sept ').replace(/8/g, 'huit ').replace(/9/g, 'neuf ').trim()}, disponible vingt-quatre heures sur vingt-quatre`}
          data-plausible-event-name="obseques-tel-click"
          className="ml-2 inline-flex items-center gap-1 rounded-md bg-stone-900 px-2.5 py-1 text-sm font-semibold text-white hover:bg-stone-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-stone-900 focus-visible:ring-offset-2"
        >
          {contact.phoneDisplay}
        </a>
      </p>
      <p className="mt-1 text-xs text-stone-600">
        <Link href="/veille-obseques" className="underline-offset-2 hover:underline">
          En savoir plus sur la veille obsèques
        </Link>
      </p>
    </div>
  )
}
