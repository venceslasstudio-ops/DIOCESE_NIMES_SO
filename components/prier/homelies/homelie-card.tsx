import Link from 'next/link'
import { Card, CardHeader, CardTitle, CardContent } from '../../ui/card'
import type { Homely as Homelie } from '../../../payload-types'
import { format } from 'date-fns'
import { fr } from 'date-fns/locale'
import { Headphones, FileText } from 'lucide-react'

interface Props {
  homelie: Homelie
  priority?: boolean
  showParoisse?: boolean
}

export function HomelieCard({ homelie, priority, showParoisse }: Props) {
  const dateFormatted = format(new Date(homelie.date), 'dd MMMM yyyy', { locale: fr })
  const paroisseName = typeof homelie.paroisse === 'object' && homelie.paroisse !== null ? homelie.paroisse.nom : ''
  
  const hasAudio = !!homelie.audio
  const hasTranscript = !!homelie.transcript && 
    (typeof homelie.transcript === 'object' && 'root' in homelie.transcript)

  return (
    <Card className="group relative flex h-full flex-col overflow-hidden transition-all hover:shadow-md border-border/40">
      <CardHeader className="pb-3 gap-2">
        <div className="flex justify-between items-start gap-2">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
            {dateFormatted}
          </p>
          <div className="flex items-center gap-1.5 text-muted-foreground" aria-hidden="true">
            {hasAudio && <Headphones className="h-4 w-4" aria-label="Audio disponible" />}
            {hasTranscript && <FileText className="h-4 w-4" aria-label="Transcription disponible" />}
          </div>
        </div>
        <CardTitle className="text-xl leading-tight line-clamp-2">
          <Link
            href={`/prier/homelies/${homelie.slug}`}
            className="before:absolute before:inset-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md"
          >
            {homelie.titre}
          </Link>
        </CardTitle>
      </CardHeader>
      <CardContent className="mt-auto pt-0 flex flex-col gap-1">
        <p className="text-sm font-medium">Par {homelie.pretre}</p>
        {showParoisse && paroisseName && (
          <p className="text-xs text-muted-foreground">{paroisseName}</p>
        )}
      </CardContent>
    </Card>
  )
}
