export function MissionCardSkeleton() {
  return (
    <article className="border-border bg-card animate-pulse rounded-xl border p-4">
      <div className="bg-muted mb-3 h-4 w-20 rounded-full" />
      <div className="bg-muted mb-2 h-6 w-3/4 rounded" />
      <div className="bg-muted mb-4 h-4 w-1/2 rounded" />
      <div className="mb-4 flex gap-2">
        <div className="bg-muted h-6 w-16 rounded-full" />
        <div className="bg-muted h-6 w-16 rounded-full" />
      </div>
      <div className="bg-muted ml-auto h-9 w-28 rounded" />
    </article>
  )
}
