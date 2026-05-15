'use client'

interface StepProgressDotsProps {
  current: 1 | 2 | 3 | 4
}

export function StepProgressDots({ current }: StepProgressDotsProps) {
  return (
    <nav aria-label="Progression onboarding" style={{ display: 'flex', gap: 4 }}>
      {([1, 2, 3, 4] as const).map((n) => (
        <span
          key={n}
          aria-current={n === current ? 'step' : undefined}
          style={{
            height: 3,
            borderRadius: 'var(--r-pill)',
            width: n === current ? 20 : 12,
            background: n <= current ? 'var(--c-secondary)' : 'var(--c-neutral-200)',
            transition: 'all .3s',
            display: 'inline-block',
          }}
        />
      ))}
    </nav>
  )
}
