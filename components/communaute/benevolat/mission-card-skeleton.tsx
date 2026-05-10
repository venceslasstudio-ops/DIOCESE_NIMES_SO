export function MissionCardSkeleton() {
  return (
    <article className="border-border bg-card rounded-xl border p-4 animate-pulse">
      <div className="bg-muted h-4 w-20 rounded-full mb-3" />
      <div className="bg-muted h-6 w-3/4 rounded mb-2" />
      <div className="bg-muted h-4 w-1/2 rounded mb-4" />
      <div className="flex gap-2 mb-4">
        <div className="bg-muted h-6 w-16 rounded-full" />
        <div className="bg-muted h-6 w-16 rounded-full" />
      </div>
      <div className="bg-muted h-9 w-28 rounded ml-auto" />
    </article>
  )
}
