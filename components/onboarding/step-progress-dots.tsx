'use client'

interface StepProgressDotsProps {
  current: 1 | 2 | 3 | 4
}

export function StepProgressDots({ current }: StepProgressDotsProps) {
  return (
    <nav aria-label="Progression onboarding" className="flex items-center justify-center gap-2">
      {[1, 2, 3, 4].map((n) => (
        <button
          key={n}
          type="button"
          disabled
          aria-current={n === current ? 'step' : undefined}
          className="block h-2 w-2 rounded-full transition-colors disabled:cursor-default"
          style={{
            backgroundColor: n === current ? 'var(--color-primary)' : 'var(--color-text-primary)',
            opacity: n === current ? 1 : 0.15,
          }}
        />
      ))}
    </nav>
  )
}
