export function AnnonceCardSkeleton() {
  return (
    <div
      className="border-border bg-card flex flex-col overflow-hidden rounded-xl border shadow-sm"
      aria-hidden="true"
    >
      {/* Image placeholder */}
      <div className="animate-pulse">
        <div className="bg-muted aspect-video w-full" />
        <div className="flex flex-col gap-3 p-4">
          {/* Badge */}
          <div className="bg-muted h-5 w-20 rounded-full" />
          {/* Titre */}
          <div className="space-y-2">
            <div className="bg-muted h-5 w-full rounded" />
            <div className="bg-muted h-5 w-3/4 rounded" />
          </div>
          {/* Extrait */}
          <div className="space-y-1.5">
            <div className="bg-muted h-4 w-full rounded" />
            <div className="bg-muted h-4 w-full rounded" />
            <div className="bg-muted h-4 w-2/3 rounded" />
          </div>
          {/* Footer */}
          <div className="mt-2 flex justify-between">
            <div className="bg-muted h-3 w-24 rounded" />
            <div className="bg-muted h-3 w-16 rounded" />
          </div>
        </div>
      </div>
    </div>
  )
}
