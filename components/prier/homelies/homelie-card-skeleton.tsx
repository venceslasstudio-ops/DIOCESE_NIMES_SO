import { Card, CardHeader, CardContent } from '../../ui/card'

export function HomelieCardSkeleton() {
  return (
    <Card className="flex flex-col h-full animate-pulse border-border/40">
      <CardHeader className="pb-3 gap-2">
        <div className="h-4 w-1/3 rounded-full bg-muted" />
        <div className="h-6 w-3/4 rounded-md bg-muted" />
      </CardHeader>
      <CardContent className="mt-auto pt-0 flex gap-4">
        <div className="h-4 w-1/4 rounded-full bg-muted" />
        <div className="h-4 w-1/4 rounded-full bg-muted" />
      </CardContent>
    </Card>
  )
}
