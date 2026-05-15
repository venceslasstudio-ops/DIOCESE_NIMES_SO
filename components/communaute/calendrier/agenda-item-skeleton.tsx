export function AgendaItemSkeleton() {
  return (
    <article className="border-border/50 bg-card flex h-[134px] animate-pulse flex-col gap-2 rounded-xl border p-4">
      <div className="flex items-center gap-2">
        <div className="bg-muted h-5 w-12 rounded" />
        <div className="bg-muted h-5 w-16 rounded-full" />
      </div>
      <div className="bg-muted mt-1 h-6 w-3/4 rounded" />
      <div className="mt-auto flex items-center gap-1.5">
        <div className="bg-muted h-4 w-4 shrink-0 rounded-full" />
        <div className="bg-muted h-4 w-1/2 rounded" />
      </div>
    </article>
  )
}
