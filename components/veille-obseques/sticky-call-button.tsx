'use client'

import { trackEvent } from '../../lib/analytics/plausible'

interface StickyCallButtonProps {
  phoneE164: string
  phoneDisplay: string
}

const FRENCH_UNITS = [
  'zéro',
  'un',
  'deux',
  'trois',
  'quatre',
  'cinq',
  'six',
  'sept',
  'huit',
  'neuf',
  'dix',
  'onze',
  'douze',
  'treize',
  'quatorze',
  'quinze',
  'seize',
]

function spellTwoDigitNumber(n: number): string {
  if (n < 17) return FRENCH_UNITS[n] ?? String(n)
  if (n < 20) return `dix-${FRENCH_UNITS[n - 10] ?? ''}`
  if (n < 70) {
    const tens = ['', '', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante']
    const t = Math.floor(n / 10)
    const u = n % 10
    if (u === 0) return tens[t] ?? ''
    if (u === 1) return `${tens[t] ?? ''} et un`
    return `${tens[t] ?? ''}-${FRENCH_UNITS[u] ?? ''}`
  }
  if (n < 80) {
    const u = n - 60
    if (u === 11) return 'soixante et onze'
    return `soixante-${spellTwoDigitNumber(u)}`
  }
  if (n === 80) return 'quatre-vingts'
  if (n < 100) {
    return `quatre-vingt-${spellTwoDigitNumber(n - 80)}`
  }
  return String(n)
}

function spellPhoneForAria(display: string): string {
  const digits = display.replace(/\D/g, '')
  const pairs: string[] = []
  for (let i = 0; i < digits.length; i += 2) {
    const chunk = digits.slice(i, i + 2)
    if (chunk.length === 2) {
      const n = Number(chunk)
      pairs.push(n < 10 ? `zéro ${FRENCH_UNITS[n] ?? ''}` : spellTwoDigitNumber(n))
    } else if (chunk.length === 1) {
      pairs.push(FRENCH_UNITS[Number(chunk)] ?? '')
    }
  }
  return pairs.join(', ')
}

export function StickyCallButton({ phoneE164, phoneDisplay }: StickyCallButtonProps) {
  const spelled = spellPhoneForAria(phoneDisplay)

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-50 border-t bg-white p-3 shadow-lg motion-reduce:transition-none md:hidden"
      role="region"
      aria-label="Appel rapide veille obsèques"
    >
      <a
        href={`tel:${phoneE164}`}
        aria-label={`Appeler la ligne d'urgence obsèques au ${spelled}, disponible vingt-quatre heures sur vingt-quatre`}
        data-plausible-event-name="obseques-tel-click"
        className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-xl bg-stone-900 font-semibold text-white hover:bg-stone-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-stone-900 focus-visible:ring-offset-2"
        onClick={() => {
          trackEvent('obseques-tel-click')
        }}
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={1.5}
          stroke="currentColor"
          className="size-6"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 0 0 2.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.04 12.04 0 0 1-6.424-6.424c-.162-.441.004-.928.38-1.21l1.293-.97c.362-.271.527-.734.417-1.173L6.395 2.02c-.125-.5-.575-.852-1.091-.852H4.125A2.25 2.25 0 0 0 2.25 4.125v2.25Z"
          />
        </svg>
        Appeler {phoneDisplay}
      </a>
    </div>
  )
}
