'use client'

import { useEffect } from 'react'

interface UseGlobalSearchShortcutOptions {
  onOpen: () => void
  enabled?: boolean
}

/**
 * Listens for global keyboard shortcuts to open search:
 * - `/` (slash) — unless focus is in an input/textarea/contenteditable
 * - `Ctrl+K` / `Cmd+K` — standard command palette shortcut
 */
export function useGlobalSearchShortcut({
  onOpen,
  enabled = true,
}: UseGlobalSearchShortcutOptions): void {
  useEffect(() => {
    if (!enabled) return

    function handleKeyDown(e: KeyboardEvent) {
      // Cmd+K / Ctrl+K — always opens
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        onOpen()
        return
      }

      // `/` — only if not focused in an editable element
      if (e.key === '/') {
        const target = e.target as HTMLElement | null
        if (!target) return

        const tag = target.tagName.toLowerCase()
        const isEditable =
          tag === 'input' || tag === 'textarea' || tag === 'select' || target.isContentEditable

        if (!isEditable) {
          e.preventDefault()
          onOpen()
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [onOpen, enabled])
}
