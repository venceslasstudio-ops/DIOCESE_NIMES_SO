export function ConversationSkeleton() {
  return (
    <div style={{ padding: '6px 0' }}>
      {Array.from({ length: 5 }).map((_, i) => (
        <div
          key={i}
          style={{
            display: 'flex',
            gap: 12,
            padding: '12px 16px',
            borderBottom: '1px solid var(--c-divider)',
            alignItems: 'flex-start',
          }}
        >
          <div
            style={{
              width: 42,
              height: 42,
              borderRadius: '50%',
              background: 'var(--c-neutral-100)',
              flexShrink: 0,
            }}
          />
          <div style={{ flex: 1, paddingTop: 2 }}>
            <div
              style={{
                height: 13,
                width: 120,
                borderRadius: 6,
                background: 'var(--c-neutral-100)',
                marginBottom: 8,
              }}
            />
            <div
              style={{
                height: 12,
                width: '80%',
                borderRadius: 6,
                background: 'var(--c-neutral-100)',
              }}
            />
          </div>
        </div>
      ))}
    </div>
  )
}
