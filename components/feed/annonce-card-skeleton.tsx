export function AnnonceCardSkeleton() {
  return (
    <div
      className="flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-sm"
      aria-hidden="true"
    >
      {/* Image placeholder */}
      <div className="animate-pulse">
        <div className="aspect-video w-full bg-muted" />
        <div className="flex flex-col gap-3 p-4">
          {/* Badge */}
          <div className="h-5 w-20 rounded-full bg-muted" />
          {/* Titre */}
          <div className="space-y-2">
            <div className="h-5 w-full rounded bg-muted" />
            <div className="h-5 w-3/4 rounded bg-muted" />
          </div>
          {/* Extrait */}
          <div className="space-y-1.5">
            <div className="h-4 w-full rounded bg-muted" />
            <div className="h-4 w-full rounded bg-muted" />
            <div className="h-4 w-2/3 rounded bg-muted" />
          </div>
          {/* Footer */}
          <div className="mt-2 flex justify-between">
            <div className="h-3 w-24 rounded bg-muted" />
            <div className="h-3 w-16 rounded bg-muted" />
          </div>
        </div>
      </div>
    </div>
  )
}
