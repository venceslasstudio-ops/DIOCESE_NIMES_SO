import type { Demarche } from '../../lib/demarches/schema'

interface DemarcheTimelineProps {
  parcours: Demarche['parcours']
}

export function DemarcheTimeline({ parcours }: DemarcheTimelineProps) {
  return (
    <ol style={{ listStyle: 'none', padding: 0, margin: 0 }}>
      {parcours.map((step, i) => {
        const isLast = i === parcours.length - 1
        return (
          <li
            key={i}
            style={{
              display: 'flex',
              gap: 12,
              position: 'relative',
              paddingBottom: isLast ? 0 : 18,
            }}
          >
            {/* Left column: circle + connector */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                flexShrink: 0,
              }}
            >
              <div
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 16,
                  background: 'var(--c-secondary)',
                  color: '#fff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontFamily: 'var(--ff-display)',
                  fontSize: 14,
                  fontWeight: 600,
                  flexShrink: 0,
                }}
                aria-hidden="true"
              >
                {i + 1}
              </div>
              {!isLast ? (
                <div
                  style={{
                    width: 2,
                    flex: 1,
                    background: 'var(--c-neutral-200)',
                    marginTop: 4,
                  }}
                />
              ) : null}
            </div>

            {/* Right column: text */}
            <div style={{ flex: 1, paddingTop: 4 }}>
              <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--c-text)' }}>
                {step.etape}
              </div>
              <div
                style={{
                  fontSize: 12.5,
                  color: 'var(--c-text-muted)',
                  marginTop: 3,
                  lineHeight: 1.4,
                }}
              >
                {step.description}
              </div>
            </div>
          </li>
        )
      })}
    </ol>
  )
}
