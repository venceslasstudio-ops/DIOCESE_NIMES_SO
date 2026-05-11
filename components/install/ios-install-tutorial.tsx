'use client'

import { useEffect, useRef } from 'react'

import { trackEvent } from '@/lib/analytics/plausible'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

interface Props {
  open: boolean
  onClose: () => void
}

// Step 1: Share button SVG
function ShareIcon() {
  return (
    <svg viewBox="0 0 60 60" fill="none" aria-hidden="true" className="mx-auto h-16 w-16">
      <rect width="60" height="60" rx="12" fill="#F0F4FF" />
      {/* Safari toolbar */}
      <rect x="8" y="40" width="44" height="12" rx="4" fill="#E2E8F0" />
      {/* Share icon */}
      <path
        d="M30 10v22M22 18l8-8 8 8"
        stroke="#3B82F6"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="14" y="26" width="32" height="20" rx="4" fill="#BFDBFE" />
      <path
        d="M24 32h12M24 37h8"
        stroke="#3B82F6"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  )
}

// Step 2: Add to Home Screen SVG
function AddHomeIcon() {
  return (
    <svg viewBox="0 0 60 60" fill="none" aria-hidden="true" className="mx-auto h-16 w-16">
      <rect width="60" height="60" rx="12" fill="#F0FDF4" />
      {/* Phone */}
      <rect x="12" y="8" width="36" height="44" rx="5" fill="#E2E8F0" />
      <rect x="15" y="12" width="30" height="34" rx="3" fill="white" />
      {/* Home screen icons */}
      <rect x="18" y="15" width="10" height="10" rx="2" fill="#BFDBFE" />
      <rect x="32" y="15" width="10" height="10" rx="2" fill="#D1FAE5" />
      <rect x="18" y="29" width="10" height="10" rx="2" fill="#FEF3C7" />
      {/* + badge */}
      <circle cx="42" cy="42" r="10" fill="#10B981" />
      <path d="M42 37v10M37 42h10" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  )
}

// Step 3: Confirm SVG
function ConfirmIcon() {
  return (
    <svg viewBox="0 0 60 60" fill="none" aria-hidden="true" className="mx-auto h-16 w-16">
      <rect width="60" height="60" rx="12" fill="#F0FDF4" />
      {/* App icon on home screen */}
      <rect x="18" y="14" width="24" height="24" rx="6" fill="#7A9E7E" />
      <path
        d="M24 26l4 4 8-8"
        stroke="white"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Checkmark badge */}
      <circle cx="42" cy="42" r="10" fill="#10B981" />
      <path
        d="M38 42l3 3 6-6"
        stroke="white"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

const STEPS = [
  {
    icon: <ShareIcon />,
    title: '1. Touche le bouton Partager',
    description:
      "Dans Safari, touche l'icône de partage (carré avec une flèche vers le haut) dans la barre d'outils en bas.",
  },
  {
    icon: <AddHomeIcon />,
    title: '2. Choisis "Sur l\'écran d\'accueil"',
    description:
      'Fais défiler le menu vers le bas et sélectionne « Sur l\'écran d\'accueil » puis confirme avec « Ajouter ».',
  },
  {
    icon: <ConfirmIcon />,
    title: "3. L'app apparaît sur ton écran",
    description:
      "L'application est maintenant installée. Lance-la depuis ton écran d'accueil pour activer les notifications push.",
  },
]

export function IosInstallTutorial({ open, onClose }: Props) {
  const confirmBtnRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (open) confirmBtnRef.current?.focus()
  }, [open])

  function handleConfirm() {
    trackEvent('iOS Install Prompt Confirmed Installed')
    // Mark as installed (cookie expires immediately = 0 cooldown)
    document.cookie = 'iosInstalledByPrompt=1; path=/; max-age=31536000; samesite=lax'
    onClose()
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onClose() }}>
      <DialogContent
        className="max-w-sm"
        aria-describedby="ios-tutorial-desc"
      >
        <DialogHeader>
          <DialogTitle>Comment installer l&apos;app</DialogTitle>
        </DialogHeader>

        <p id="ios-tutorial-desc" className="sr-only">
          Guide étape par étape pour installer l&apos;application sur l&apos;écran d&apos;accueil de votre iPhone
        </p>

        <div className="space-y-6 py-2">
          {STEPS.map((step) => (
            <div key={step.title} className="flex flex-col items-center gap-3 text-center">
              {step.icon}
              <div>
                <p className="font-semibold text-zinc-900 dark:text-zinc-100">{step.title}</p>
                <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">{step.description}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Optional looping video */}
        <video
          className="mx-auto mt-2 w-full max-w-[240px] rounded-xl"
          src="/install/ios-install.mp4"
          autoPlay
          muted
          loop
          playsInline
          aria-label="Démonstration de l'installation"
          onError={(e) => {
            // Hide if video unavailable (e.currentTarget is already HTMLVideoElement in video onError)
            e.currentTarget.style.display = 'none'
          }}
        />

        <button
          ref={confirmBtnRef}
          onClick={handleConfirm}
          className="mt-4 w-full rounded-xl bg-primary py-3 text-sm font-semibold text-white transition hover:bg-primary/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          C&apos;est fait, j&apos;ai installé ✓
        </button>
      </DialogContent>
    </Dialog>
  )
}
