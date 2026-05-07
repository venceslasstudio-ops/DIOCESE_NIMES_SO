import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Maintenance — Paroisse Nîmes Sud-Ouest',
  robots: { index: false },
}

export default function MaintenancePage() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center gap-8 px-6 py-16 text-center">
      <div className="flex flex-col items-center gap-4">
        <div
          className="flex h-24 w-24 items-center justify-center rounded-full"
          style={{ background: 'var(--color-surface-raised, rgba(122,158,126,0.12))' }}
          aria-hidden="true"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="44"
            height="44"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="opacity-50"
            aria-hidden="true"
          >
            <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
          </svg>
        </div>

        <div>
          <h1 className="font-display text-2xl font-semibold">Site en maintenance</h1>
          <p className="mt-2 max-w-xs text-sm opacity-60">
            Nous effectuons une mise à jour. Le site sera de nouveau disponible très prochainement.
          </p>
          <p className="mt-3 text-sm font-medium opacity-80">Merci de votre patience.</p>
        </div>
      </div>

      <div
        className="w-full max-w-xs rounded-2xl p-4 text-sm opacity-60"
        style={{ background: 'var(--color-surface-raised, rgba(122,158,126,0.08))' }}
      >
        <p>Pour toute urgence pastorale :</p>
        <p className="mt-1 font-medium">06 08 93 81 07</p>
        <p className="text-xs opacity-60">Veille obsèques</p>
      </div>
    </div>
  )
}
