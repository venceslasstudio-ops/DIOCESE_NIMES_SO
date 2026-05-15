import { Card, CardHeader, CardContent } from '../../ui/card'

export function HomelieCardSkeleton() {
  return (
    <Card className="border-border/40 flex h-full animate-pulse flex-col">
      <CardHeader className="gap-2 pb-3">
        <div className="bg-muted h-4 w-1/3 rounded-full" />
        <div className="bg-muted h-6 w-3/4 rounded-md" />
      </CardHeader>
      <CardContent className="mt-auto flex gap-4 pt-0">
        <div className="bg-muted h-4 w-1/4 rounded-full" />
        <div className="bg-muted h-4 w-1/4 rounded-full" />
      </CardContent>
    </Card>
  )
}
