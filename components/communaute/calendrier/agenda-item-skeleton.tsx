export function AgendaItemSkeleton() {
  return (
    <article className="flex flex-col gap-2 p-4 rounded-xl border border-border/50 bg-card animate-pulse h-[134px]">
      <div className="flex items-center gap-2">
        <div className="h-5 w-12 bg-muted rounded" />
        <div className="h-5 w-16 bg-muted rounded-full" />
      </div>
      <div className="h-6 w-3/4 bg-muted rounded mt-1" />
      <div className="flex items-center gap-1.5 mt-auto">
        <div className="h-4 w-4 bg-muted rounded-full shrink-0" />
        <div className="h-4 w-1/2 bg-muted rounded" />
      </div>
    </article>
  )
}
