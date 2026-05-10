export function GroupeCardSkeleton() {
  return (
    <div className="border-border bg-card flex flex-col overflow-hidden rounded-xl border">
      <div className="bg-muted aspect-square w-full animate-pulse" />
      <div className="flex flex-1 flex-col p-4">
        <div className="bg-muted mb-2 h-5 w-16 animate-pulse rounded-full" />
        <div className="bg-muted mb-1 h-6 w-3/4 animate-pulse rounded" />
        <div className="bg-muted h-4 w-1/2 animate-pulse rounded" />
      </div>
    </div>
  )
}
