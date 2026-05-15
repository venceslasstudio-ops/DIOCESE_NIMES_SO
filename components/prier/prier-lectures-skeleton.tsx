export function PrierLecturesSkeleton() {
  return (
    <div aria-label="Chargement des lectures du jour" aria-busy="true">
      {/* Saint section skeleton */}
      <div
        style={{
          display: 'flex',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          padding: '20px 16px 8px',
        }}
      >
        <div
          style={{
            height: 10,
            width: 90,
            borderRadius: 4,
            background: 'var(--c-neutral-200)',
            animation: 'pulse 1.5s ease-in-out infinite',
          }}
        />
      </div>
      <div style={{ padding: '0 16px' }}>
        <div
          style={{
            background: 'var(--c-surface)',
            border: '1px solid var(--c-border)',
            borderRadius: 'var(--r-4)',
            padding: 14,
            display: 'flex',
            gap: 12,
            alignItems: 'center',
          }}
        >
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: '50%',
              background: 'var(--c-neutral-200)',
              flexShrink: 0,
              animation: 'pulse 1.5s ease-in-out infinite',
            }}
          />
          <div style={{ flex: 1 }}>
            <div
              style={{
                height: 16,
                width: '60%',
                borderRadius: 4,
                background: 'var(--c-neutral-200)',
                marginBottom: 8,
                animation: 'pulse 1.5s ease-in-out infinite',
              }}
            />
            <div
              style={{
                height: 12,
                width: '80%',
                borderRadius: 4,
                background: 'var(--c-neutral-200)',
                animation: 'pulse 1.5s ease-in-out infinite',
              }}
            />
          </div>
        </div>
      </div>

      {/* Lectures section skeleton */}
      <div
        style={{
          display: 'flex',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          padding: '20px 16px 8px',
        }}
      >
        <div
          style={{
            height: 10,
            width: 110,
            borderRadius: 4,
            background: 'var(--c-neutral-200)',
            animation: 'pulse 1.5s ease-in-out infinite',
          }}
        />
      </div>
      <div style={{ padding: '0 16px' }}>
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            style={{
              background: 'var(--c-surface)',
              border: '1px solid var(--c-border)',
              borderRadius: 'var(--r-4)',
              padding: 16,
              marginBottom: 10,
            }}
          >
            <div
              style={{
                height: 9,
                width: 80,
                borderRadius: 4,
                background: 'var(--c-neutral-200)',
                marginBottom: 8,
                animation: 'pulse 1.5s ease-in-out infinite',
              }}
            />
            <div
              style={{
                height: 16,
                width: '70%',
                borderRadius: 4,
                background: 'var(--c-neutral-200)',
                marginBottom: 6,
                animation: 'pulse 1.5s ease-in-out infinite',
              }}
            />
            <div
              style={{
                height: 10,
                width: '40%',
                borderRadius: 4,
                background: 'var(--c-neutral-200)',
                marginBottom: 16,
                animation: 'pulse 1.5s ease-in-out infinite',
              }}
            />
            {[100, 90, 95, 80].map((w, j) => (
              <div
                key={j}
                style={{
                  height: 12,
                  width: `${String(w)}%`,
                  borderRadius: 4,
                  background: 'var(--c-neutral-200)',
                  marginBottom: 6,
                  animation: 'pulse 1.5s ease-in-out infinite',
                }}
              />
            ))}
          </div>
        ))}
      </div>

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.4; }
        }
      `}</style>
    </div>
  )
}
