// @ts-nocheck
import { View, Text, Image } from '@react-pdf/renderer'
import { styles } from '../styles'

interface FeuilleFooterProps {
  paroisseNom: string
  paroisseSlug: string
  weekStart: string
  generatedAt: string
  qrDataUrl?: string | null
  siteUrl: string
}

function formatEditionNum(weekStart: string): string {
  const d = new Date(weekStart)
  const year = d.getFullYear()
  // Numéro de semaine ISO
  const target = new Date(d.valueOf())
  const dayNr = (d.getDay() + 6) % 7
  target.setDate(target.getDate() - dayNr + 3)
  const firstThursday = target.valueOf()
  target.setMonth(0, 1)
  const dayNrFirst = (target.getDay() + 6) % 7
  target.setDate(target.getDate() - dayNrFirst + 3)
  const firstThursdayYear = target.valueOf()
  const weekNum = 1 + Math.ceil((firstThursday - firstThursdayYear) / 604800000)
  return `${year.toString()}-W${weekNum.toString().padStart(2, '0')}`
}

export function FeuilleFooter({
  paroisseNom,
  paroisseSlug,
  weekStart,
  generatedAt,
  qrDataUrl,
  siteUrl,
}: FeuilleFooterProps) {
  const edition = formatEditionNum(weekStart)
  const fmt = new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Europe/Paris',
  })

  return (
    <View style={styles.footer} fixed>
      <View style={styles.footerLeft}>
        {qrDataUrl ? <Image src={qrDataUrl} style={{ width: 18, height: 18 }} alt="" /> : null}
        <Text style={styles.footerUrl}>
          {siteUrl.replace(/^https?:\/\//, '')}/paroisses/{paroisseSlug}
        </Text>
      </View>

      <View style={styles.footerCenter}>
        <Text style={styles.footerText}>
          Feuille paroissiale générée le {fmt.format(new Date(generatedAt))} — Édition N° {edition}{' '}
          — Paroisse {paroisseNom}
        </Text>
      </View>

      <View style={styles.footerRight}>
        <Text style={styles.footerText}>N&apos;imprimez que si nécessaire</Text>
      </View>
    </View>
  )
}
