'use client'

import { useId, useState } from 'react'

export interface FaqItem {
  question: string
  reponse: string
}

interface FaqAccordionProps {
  items: FaqItem[]
  /** id du heading qui regroupe l'accordéon, pour le `aria-labelledby` éventuel. */
  headingId?: string
  /** Suivi analytique optionnel : appelé à chaque ouverture (pas à la fermeture). */
  onItemOpen?: (question: string) => void
}

export function FaqAccordion({ items, headingId, onItemOpen }: FaqAccordionProps) {
  const baseId = useId()
  const [openIndex, setOpenIndex] = useState<number | null>(null)

  function toggle(index: number) {
    setOpenIndex((current) => {
      if (current === index) return null
      // Notifier seulement quand on ouvre
      const item = items[index]
      if (item) onItemOpen?.(item.question)
      return index
    })
  }

  function handleKey(event: React.KeyboardEvent<HTMLButtonElement>, index: number) {
    const container = event.currentTarget.closest('ul')
    const buttons = Array.from(
      container?.querySelectorAll<HTMLButtonElement>('[data-faq-trigger]') ?? [],
    )
    if (!buttons.length) return

    switch (event.key) {
      case 'ArrowDown': {
        event.preventDefault()
        const next = buttons[(index + 1) % buttons.length]
        next?.focus()
        break
      }
      case 'ArrowUp': {
        event.preventDefault()
        const prev = buttons[(index - 1 + buttons.length) % buttons.length]
        prev?.focus()
        break
      }
      case 'Home': {
        event.preventDefault()
        buttons[0]?.focus()
        break
      }
      case 'End': {
        event.preventDefault()
        buttons[buttons.length - 1]?.focus()
        break
      }
      default:
        break
    }
  }

  return (
    <ul
      className="divide-y divide-[var(--color-border)]/30 rounded-lg border border-[var(--color-border)]/30 bg-[var(--color-background)]"
      {...(headingId ? { 'aria-labelledby': headingId } : {})}
    >
      {items.map((item, index) => {
        const isOpen = openIndex === index
        const buttonId = `${baseId}-trigger-${String(index)}`
        const panelId = `${baseId}-panel-${String(index)}`
        return (
          <li key={item.question}>
            <h3 className="font-display text-base font-medium">
              <button
                id={buttonId}
                type="button"
                data-faq-trigger
                aria-expanded={isOpen}
                aria-controls={panelId}
                className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-[var(--color-primary)]/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] focus-visible:ring-inset"
                onClick={() => {
                  toggle(index)
                }}
                onKeyDown={(e) => {
                  handleKey(e, index)
                }}
              >
                <span className="text-sm font-medium md:text-base">{item.question}</span>
                <span
                  aria-hidden="true"
                  className={`shrink-0 text-[var(--color-text-primary)]/60 transition-transform motion-safe:duration-200 ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                >
                  ▾
                </span>
              </button>
            </h3>
            <section
              id={panelId}
              aria-labelledby={buttonId}
              hidden={!isOpen}
              className="px-4 pb-4 text-sm text-[var(--color-text-primary)]/85"
            >
              <p className="whitespace-pre-line">{item.reponse}</p>
            </section>
          </li>
        )
      })}
    </ul>
  )
}
