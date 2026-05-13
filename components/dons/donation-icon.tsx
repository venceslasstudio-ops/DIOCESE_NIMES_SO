import type { DonationIcon } from '../../lib/dons/schema'

interface DonationIconProps {
  name: DonationIcon
  className?: string
}

export function DonationIcon({ name, className = 'h-8 w-8' }: DonationIconProps) {
  switch (name) {
    case 'heart':
      return (
        <svg
          className={className}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z"
          />
        </svg>
      )
    case 'wallet':
      return (
        <svg
          className={className}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M21 12a2.25 2.25 0 0 0-2.25-2.25H15a3 3 0 1 1-6 0H5.25A2.25 2.25 0 0 0 3 12m18 0v6a2.25 2.25 0 0 1-2.25 2.25H5.25A2.25 2.25 0 0 1 3 18v-6m18 0V9a2.25 2.25 0 0 0-2.25-2.25H5.25A2.25 2.25 0 0 0 3 9v3"
          />
        </svg>
      )
    case 'mission':
      return (
        <svg
          className={className}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M15.59 14.37a6 6 0 0 1-5.84 7.18 6 6 0 0 1-5.84-7.18c.96-.42 2.5-1.02 3.68-1.36a2.87 2.87 0 0 0 2.32-2.32c.34-1.18.94-2.72 1.36-3.68a6 6 0 0 1 7.18 5.84c-.42.96-1.02 2.5-1.36 3.68a2.87 2.87 0 0 0-2.32 2.32Z"
          />
          <path strokeLinecap="round" strokeLinejoin="round" d="m15.59 14.37-2.12 2.12" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 3.75 6.75 6.75" />
          <path strokeLinecap="round" strokeLinejoin="round" d="m14.25 3.75 3 3" />
        </svg>
      )
    case 'sos':
      return (
        <svg
          className={className}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z"
          />
        </svg>
      )
    case 'church':
      return (
        <svg
          className={className}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 3v2.25m6.364.386-1.591 1.591M21 12h-2.25m-.386 6.364-1.591-1.591M12 18.75V21m-4.773-4.227-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0Z"
          />
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 21h18M4 18h16v3H4v-3Z" />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 7.5V3l-4 2.25 4 2.25 4-2.25-4-2.25Z"
          />
        </svg>
      )
    case 'will':
      return (
        <svg
          className={className}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12m-8.25 3.75h16.5M3.75 6.75h16.5"
          />
        </svg>
      )
    default:
      return null
  }
}
