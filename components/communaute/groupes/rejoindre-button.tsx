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
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        background: 'var(--c-secondary)',
        color: '#fff',
        borderRadius: 'var(--r-3)',
        padding: '12px 20px',
        fontSize: 14,
        fontWeight: 600,
        textDecoration: 'none',
        width: '100%',
        boxSizing: 'border-box' as const,
      }}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="m3 7 9 6 9-6" />
      </svg>
      Rejoindre ce groupe
    </a>
  )
}
