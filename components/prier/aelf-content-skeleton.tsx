export function AelfContentSkeleton() {
  return (
    <div
      className="animate-pulse space-y-16"
      aria-label="Chargement des lectures du jour"
      aria-busy="true"
    >
      {[0, 1].map((i) => (
        <div key={i} className="space-y-10">
          <div className="space-y-12">
            {[0, 1].map((j) => (
              <div
                key={j}
                className="rounded-3xl border border-neutral-200/50 bg-white/80 p-6 shadow-sm backdrop-blur-sm md:p-10 dark:border-neutral-800/50 dark:bg-[#1C211D]/80"
              >
                <div className="mx-auto mb-6 max-w-prose space-y-3">
                  <div className="h-3 w-24 rounded bg-neutral-200 dark:bg-neutral-700" />
                  <div className="h-7 w-3/4 rounded-lg bg-neutral-200 dark:bg-neutral-700" />
                  <div className="h-4 w-1/3 rounded bg-neutral-200 dark:bg-neutral-700" />
                </div>
                <div className="mx-auto max-w-prose space-y-2">
                  {[100, 90, 95, 85, 92].map((w, k) => (
                    <div
                      key={k}
                      className="h-4 rounded bg-neutral-200 dark:bg-neutral-700"
                      style={{ width: `${String(w)}%` }}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
