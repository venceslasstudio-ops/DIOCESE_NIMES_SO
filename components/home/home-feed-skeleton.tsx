export function HomeFeedSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <div
          key={i}
          className="border-border bg-card/60 flex flex-col overflow-hidden rounded-xl border shadow-sm"
        >
          <div className="bg-muted aspect-video w-full animate-pulse" />
          <div className="flex flex-1 flex-col gap-2 p-4">
            <div className="bg-muted h-5 w-20 animate-pulse rounded-full" />
            <div className="bg-muted h-6 w-3/4 animate-pulse rounded" />
            <div className="bg-muted mt-2 h-4 w-full animate-pulse rounded" />
            <div className="bg-muted h-4 w-2/3 animate-pulse rounded" />
            <div className="mt-auto flex items-center justify-between pt-2">
              <div className="bg-muted h-3 w-16 animate-pulse rounded" />
              <div className="bg-muted h-3 w-24 animate-pulse rounded" />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
