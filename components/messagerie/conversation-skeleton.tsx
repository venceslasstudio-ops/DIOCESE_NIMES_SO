export function ConversationSkeleton() {
  return (
    <div className="space-y-3 px-4 py-3">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="flex items-center gap-3">
          <div className="bg-muted h-10 w-10 shrink-0 rounded-full" />
          <div className="flex-1 space-y-1.5">
            <div className="bg-muted h-3 w-24 rounded" />
            <div className="bg-muted h-3 w-full rounded" />
          </div>
        </div>
      ))}
    </div>
  )
}
