'use client'

import { useId } from 'react'

export type OrientationGroup = 'enfant' | 'deuil' | 'sacrement-perso' | 'curieux'

const OPTIONS: { value: OrientationGroup; label: string; description: string }[] = [
  {
    value: 'enfant',
    label: 'Pour mon enfant',
    description: 'Baptême, première communion, profession de foi',
  },
  {
    value: 'deuil',
    label: 'Pour un proche décédé',
    description: 'Obsèques chrétiennes',
  },
  {
    value: 'sacrement-perso',
    label: 'Pour moi (sacrement)',
    description: 'Confirmation, mariage, confession',
  },
  {
    value: 'curieux',
    label: 'Je découvre',
    description: "Première fois à l'église, questions",
  },
]

function focusFirstCardInGroup(group: OrientationGroup) {
  if (typeof document === 'undefined') return
  const section = document.getElementById(`group-${group}`)
  if (!section) return
  section.scrollIntoView({
    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    block: 'start',
  })
  const firstCardLink = section.querySelector<HTMLAnchorElement>('[data-demarche-card] a')
  if (firstCardLink) {
    firstCardLink.focus({ preventScroll: true })
  }
}

export function OrientationQuickPicker() {
  const id = useId()
  return (
    <fieldset
      className="rounded-2xl border border-[var(--color-border)]/30 bg-[var(--color-background)] p-5 md:p-6"
      aria-describedby={`${id}-hint`}
    >
      <legend className="font-display text-lg font-semibold text-[var(--color-text-primary)]">
        Que cherches-tu&nbsp;?
      </legend>
      <p id={`${id}-hint`} className="mb-4 text-sm text-[var(--color-text-primary)]/70">
        Choisis ce qui te correspond le mieux — on t&apos;emmène à la bonne section.
      </p>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {OPTIONS.map((option) => {
          const inputId = `${id}-${option.value}`
          return (
            <label
              key={option.value}
              htmlFor={inputId}
              className="group flex cursor-pointer items-start gap-3 rounded-lg border border-[var(--color-border)]/30 p-3 transition-colors hover:bg-[var(--color-primary)]/5 has-[:checked]:border-[var(--color-primary)] has-[:checked]:bg-[var(--color-primary)]/10 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[var(--color-primary)]"
            >
              <input
                id={inputId}
                type="radio"
                name={`${id}-orientation`}
                value={option.value}
                aria-label={option.label}
                onChange={() => {
                  focusFirstCardInGroup(option.value)
                }}
                className="mt-1 h-4 w-4 accent-[var(--color-primary)]"
              />
              <span className="flex flex-col">
                <span className="text-sm font-semibold">{option.label}</span>
                <span className="text-xs text-[var(--color-text-primary)]/70">
                  {option.description}
                </span>
              </span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
