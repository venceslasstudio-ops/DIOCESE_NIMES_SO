import { getPayload } from '@/lib/payload/getPayloadHMR'
import { Card, CardContent } from '@/components/ui/card'
import { Flame } from 'lucide-react'

type Intention = {
  id: string
  texte: string
  anonyme?: boolean | null
  prenom?: string | null
}

export default async function IntentionsFeed() {
  const payload = await getPayload()
  
  const result = await payload.find({
    collection: 'intentions-priere',
    where: {
      statut: {
        equals: 'approved',
      },
    },
    sort: '-createdAt',
    limit: 50,
    depth: 0,
  })

  const intentions = result.docs as unknown as Intention[]

  if (intentions.length === 0) {
    return (
      <div className="py-8 text-center text-muted-foreground">
        Aucune intention pour le moment. Soyez le premier à confier une intention.
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {intentions.map((intention) => (
        <Card key={intention.id} className="overflow-hidden border-none shadow-sm bg-surface/50">
          <CardContent className="p-6">
            <div className="flex items-start gap-4">
              <div className="mt-1 shrink-0 rounded-full bg-primary/10 p-2 text-primary">
                <Flame className="h-5 w-5" />
              </div>
              <div className="flex-1 space-y-2">
                <p className="whitespace-pre-wrap text-base italic leading-relaxed text-secondary-foreground">
                  &quot;{intention.texte}&quot;
                </p>
                <div className="flex items-center justify-between text-sm text-muted-foreground">
                  <span>— {intention.anonyme ? 'Anonyme' : intention.prenom}</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
