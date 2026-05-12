'use client'

import { useState, useRef, useEffect } from 'react'
import { MoreVertical, Ban, Flag } from 'lucide-react'

interface ProfileMenuProps {
  userId: number
  userName: string
  onBlock?: (userId: number, userName: string) => void
  onReport?: (userId: number, userName: string) => void
  align?: 'left' | 'right'
}

export function ProfileMenu({
  userId,
  userName,
  onBlock,
  onReport,
  align = 'right',
}: ProfileMenuProps) {
  const [open, setOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    if (open) {
      document.addEventListener('mousedown', onClickOutside)
      return () => {
        document.removeEventListener('mousedown', onClickOutside)
      }
    }
  }, [open])

  const alignClass = align === 'left' ? 'left-0' : 'right-0'

  return (
    <div ref={menuRef} className="relative inline-block">
      <button
        type="button"
        onClick={() => {
          setOpen(!open)
        }}
        className="rounded-lg p-1.5 text-[var(--color-text-primary)]/50 transition-colors hover:bg-[var(--color-surface)] hover:text-[var(--color-text-primary)]"
        aria-label={`Actions pour ${userName}`}
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <MoreVertical size={18} aria-hidden="true" />
      </button>

      {open ? (
        <div
          role="menu"
          className={`absolute ${alignClass} top-full z-20 mt-1 w-48 rounded-xl border border-[var(--color-border)]/20 bg-[var(--color-background)] p-1 shadow-lg`}
        >
          {onBlock ? (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false)
                onBlock(userId, userName)
              }}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-surface)]"
            >
              <Ban size={14} className="text-red-500" aria-hidden="true" />
              Bloquer cet utilisateur
            </button>
          ) : null}
          {onReport ? (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false)
                onReport(userId, userName)
              }}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-surface)]"
            >
              <Flag size={14} className="text-amber-500" aria-hidden="true" />
              Signaler
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
