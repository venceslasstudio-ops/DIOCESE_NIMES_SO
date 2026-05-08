import { getPayload } from '@/lib/payload/getPayloadHMR'
import { Card, CardContent } from '@/components/ui/card'
import { Flame } from 'lucide-react'

interface Intention {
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
      <div className="text-muted-foreground py-8 text-center">
        Aucune intention pour le moment. Soyez le premier à confier une intention.
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {intentions.map((intention) => (
        <Card key={intention.id} className="bg-surface/50 overflow-hidden border-none shadow-sm">
          <CardContent className="p-6">
            <div className="flex items-start gap-4">
              <div className="bg-primary/10 text-primary mt-1 shrink-0 rounded-full p-2">
                <Flame className="h-5 w-5" />
              </div>
              <div className="flex-1 space-y-2">
                <p className="text-secondary-foreground text-base leading-relaxed whitespace-pre-wrap italic">
                  &quot;{intention.texte}&quot;
                </p>
                <div className="text-muted-foreground flex items-center justify-between text-sm">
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
