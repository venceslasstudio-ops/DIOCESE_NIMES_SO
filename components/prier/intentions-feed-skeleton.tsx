/** Skeleton du feed d'intentions (B4, audit 2026-06-19) : remplace le fallback
 *  texte « Chargement des intentions… » par des cartes squelettes (règle DS :
 *  jamais de spinner/texte brut pendant le chargement). */
export function IntentionsFeedSkeleton() {
  return (
    <div className="space-y-4" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          style={{
            display: 'flex',
            gap: 16,
            padding: 20,
            borderRadius: 12,
            background: 'var(--c-surface)',
            border: '1px solid var(--c-divider)',
          }}
        >
          <div
            className="animate-pulse"
            style={{
              width: 36,
              height: 36,
              borderRadius: 9999,
              background: 'var(--c-neutral-100)',
              flexShrink: 0,
            }}
          />
          <div style={{ flex: 1 }}>
            <div
              className="animate-pulse"
              style={{
                height: 12,
                width: '92%',
                borderRadius: 6,
                background: 'var(--c-neutral-100)',
              }}
            />
            <div
              className="animate-pulse"
              style={{
                height: 12,
                width: '70%',
                borderRadius: 6,
                background: 'var(--c-neutral-100)',
                marginTop: 8,
              }}
            />
            <div
              className="animate-pulse"
              style={{
                height: 10,
                width: 96,
                borderRadius: 6,
                background: 'var(--c-neutral-100)',
                marginTop: 16,
              }}
            />
          </div>
        </div>
      ))}
    </div>
  )
}
