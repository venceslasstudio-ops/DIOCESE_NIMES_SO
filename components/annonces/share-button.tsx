'use client'

import { useState, useRef, useEffect } from 'react'

interface Props {
  url: string
  title: string
  text: string
  /** Affiche uniquement l'icône sans label texte (usage AppBar) */
  iconOnly?: boolean
}

export function ShareButton({ url, title, text, iconOnly = false }: Props) {
  const [copied, setCopied] = useState(false)
  const [open, setOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  const canNativeShare = typeof navigator !== 'undefined' && 'share' in navigator

  const handleNativeShare = async () => {
    try {
      await navigator.share({ url, title, text })
    } catch {
      // Utilisateur a annulé ou partage indisponible
    }
  }

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setOpen(false)
      setTimeout(() => {
        setCopied(false)
      }, 2000)
    } catch {
      // Clipboard non disponible
    }
  }

  const handleEmailShare = () => {
    const subject = encodeURIComponent(title)
    const body = encodeURIComponent(`${text}\n\n${url}`)
    window.open(`mailto:?subject=${subject}&body=${body}`, '_self')
    setOpen(false)
  }

  // Fermer le menu si clic extérieur
  useEffect(() => {
    if (!open) return
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => {
      document.removeEventListener('mousedown', handler)
    }
  }, [open])

  // Fermer sur Escape
  useEffect(() => {
    if (!open) return
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', handler)
    return () => {
      document.removeEventListener('keydown', handler)
    }
  }, [open])

  const iconBtnStyle: React.CSSProperties = iconOnly
    ? {
        width: 36,
        height: 36,
        borderRadius: 18,
        border: 'none',
        background: 'transparent',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: 'pointer',
        color: 'var(--c-text-secondary)',
      }
    : {}

  if (canNativeShare) {
    return (
      <button
        type="button"
        onClick={() => {
          void handleNativeShare()
        }}
        aria-label="Partager cette annonce"
        className={
          iconOnly
            ? ''
            : 'border-border text-foreground hover:bg-accent focus-visible:outline-ring inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2'
        }
        style={iconOnly ? iconBtnStyle : undefined}
      >
        <ShareIcon size={iconOnly ? 20 : 16} />
        {iconOnly ? null : 'Partager'}
      </button>
    )
  }

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => {
          setOpen((prev) => !prev)
        }}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Partager cette annonce"
        className={
          iconOnly
            ? ''
            : 'border-border text-foreground hover:bg-accent focus-visible:outline-ring inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2'
        }
        style={iconOnly ? iconBtnStyle : undefined}
      >
        <ShareIcon size={iconOnly ? 20 : 16} />
        {iconOnly ? null : copied ? 'Lien copie !' : 'Partager'}
      </button>

      {open ? (
        <div
          role="menu"
          className="border-border bg-popover absolute right-0 bottom-full mb-2 w-52 rounded-lg border shadow-md"
        >
          <button
            role="menuitem"
            type="button"
            onClick={() => void handleCopyLink()}
            className="text-popover-foreground hover:bg-accent focus-visible:bg-accent flex w-full items-center gap-2 rounded-t-lg px-4 py-2.5 text-left text-sm"
          >
            <CopyIcon />
            Copier le lien
          </button>
          <div className="bg-border h-px" />
          <button
            role="menuitem"
            type="button"
            onClick={handleEmailShare}
            className="text-popover-foreground hover:bg-accent focus-visible:bg-accent flex w-full items-center gap-2 rounded-b-lg px-4 py-2.5 text-left text-sm"
          >
            <MailIcon />
            Partager par email
          </button>
        </div>
      ) : null}
    </div>
  )
}

function ShareIcon({ size = 16 }: { size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
      <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
    </svg>
  )
}

function CopyIcon() {
  return (
    <svg
      aria-hidden="true"
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="9" y="9" width="13" height="13" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  )
}

function MailIcon() {
  return (
    <svg
      aria-hidden="true"
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
      <polyline points="22,6 12,13 2,6" />
    </svg>
  )
}
