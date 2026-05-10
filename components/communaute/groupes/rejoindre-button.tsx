'use client'

import { trackEvent } from '../../../lib/analytics/plausible'

interface Props {
  email: string
  slug: string
}

export function RejoindreButton({ email, slug }: Props) {
  return (
    <a
      href={`mailto:${email}`}
      onClick={() => {
        trackEvent('Groupe Rejoindre Click', { slug })
      }}
      className="bg-primary text-primary-foreground focus-visible:outline-primary inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold shadow transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2"
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
        <polyline points="22,6 12,13 2,6" />
      </svg>
      Rejoindre ce groupe
    </a>
  )
}
