export function GroupeCardSkeleton() {
  return (
    <div
      style={{
        background: 'var(--c-surface)',
        borderRadius: 'var(--r-3)',
        border: '1px solid var(--c-border)',
        overflow: 'hidden',
      }}
    >
      {/* Image header skeleton 84px */}
      <div
        style={{ height: 84, background: 'var(--c-neutral-100)' }}
        className="animate-pulse"
      />
      <div style={{ padding: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div
            style={{
              height: 18,
              width: 56,
              borderRadius: 'var(--r-pill)',
              background: 'var(--c-neutral-100)',
            }}
            className="animate-pulse"
          />
          <div
            style={{ width: 7, height: 7, borderRadius: '50%', background: 'var(--c-neutral-200)' }}
            className="animate-pulse"
          />
        </div>
        <div
          style={{
            height: 18,
            width: '75%',
            borderRadius: 'var(--r-2)',
            background: 'var(--c-neutral-100)',
            marginTop: 8,
          }}
          className="animate-pulse"
        />
        <div
          style={{
            height: 13,
            width: '50%',
            borderRadius: 'var(--r-2)',
            background: 'var(--c-neutral-100)',
            marginTop: 6,
          }}
          className="animate-pulse"
        />
      </div>
    </div>
  )
}
