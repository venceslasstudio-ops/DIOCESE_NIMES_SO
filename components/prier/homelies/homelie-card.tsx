import Link from 'next/link'
import { Card, CardHeader, CardTitle, CardContent } from '../../ui/card'
import type { Homelie } from '../../../payload-types'
import { format } from 'date-fns'
import { fr } from 'date-fns/locale'
import { Headphones, FileText } from 'lucide-react'

interface Props {
  homelie: Homelie
  showParoisse?: boolean
}

export function HomelieCard({ homelie, showParoisse }: Props) {
  const dateFormatted = format(new Date(homelie.date), 'dd MMMM yyyy', { locale: fr })
  const paroisseName = typeof homelie.paroisse === 'object' ? homelie.paroisse.nom : ''

  const hasAudio = Boolean(homelie.audio)
  const hasTranscript = Boolean(
    homelie.transcript && typeof homelie.transcript === 'object' && 'root' in homelie.transcript,
  )

  return (
    <Card className="group border-border/40 relative flex h-full flex-col overflow-hidden transition-all hover:shadow-md">
      <CardHeader className="gap-2 pb-3">
        <div className="flex items-start justify-between gap-2">
          <p className="text-muted-foreground text-xs font-medium tracking-wider uppercase">
            {dateFormatted}
          </p>
          <div className="text-muted-foreground flex items-center gap-1.5" aria-hidden="true">
            {hasAudio ? <Headphones className="h-4 w-4" aria-label="Audio disponible" /> : null}
            {hasTranscript ? (
              <FileText className="h-4 w-4" aria-label="Transcription disponible" />
            ) : null}
          </div>
        </div>
        <CardTitle className="line-clamp-2 text-xl leading-tight">
          <Link
            href={`/prier/homelies/${homelie.slug ?? ''}`}
            className="focus-visible:ring-ring rounded-md before:absolute before:inset-0 focus-visible:ring-2 focus-visible:outline-none"
          >
            {homelie.titre}
          </Link>
        </CardTitle>
      </CardHeader>
      <CardContent className="mt-auto flex flex-col gap-1 pt-0">
        <p className="text-sm font-medium">Par {homelie.pretre}</p>
        {showParoisse && paroisseName ? (
          <p className="text-muted-foreground text-xs">{paroisseName}</p>
        ) : null}
      </CardContent>
    </Card>
  )
}
