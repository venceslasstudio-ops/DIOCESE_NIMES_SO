/**
 * Skeleton screens pour la page /notifications.
 * Jamais de spinner brut — cf. CLAUDE.md.
 */
export function NotificationsSkeleton() {
  return (
    <div
      className="mx-auto max-w-3xl px-4 py-8"
      aria-busy="true"
      aria-label="Chargement des notifications"
    >
      <div className="mb-6 flex items-center justify-between">
        <div className="bg-muted h-8 w-40 animate-pulse rounded" />
        <div className="bg-muted h-9 w-32 animate-pulse rounded" />
      </div>
      <div className="mb-4 flex gap-2">
        <div className="bg-muted h-9 w-24 animate-pulse rounded" />
        <div className="bg-muted h-9 w-24 animate-pulse rounded" />
      </div>
      <div className="space-y-4">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="bg-muted h-20 w-full animate-pulse rounded-lg" />
        ))}
      </div>
    </div>
  )
}
