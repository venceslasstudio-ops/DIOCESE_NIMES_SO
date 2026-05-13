// @ts-nocheck
import { View, Text, Image } from '@react-pdf/renderer'
import { styles } from '../styles'
import type { Paroisse } from '@/payload-types'

interface FeuilleHeaderProps {
  paroisse: Paroisse
  weekStart: string // ISO
  weekEnd: string // ISO
  logoParoisseUrl?: string | null
  logoDioceseUrl?: string | null
}

function formatSemaine(weekStart: string, weekEnd: string): string {
  const s = new Date(weekStart)
  const e = new Date(weekEnd)
  const fmt = new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Europe/Paris',
  })
  return `Semaine du ${fmt.format(s).replace(/^\w/, (c) => c.toLowerCase())} au ${fmt.format(e).replace(/^\w/, (c) => c.toLowerCase())}`
}

export function FeuilleHeader({
  paroisse,
  weekStart,
  weekEnd,
  logoParoisseUrl,
  logoDioceseUrl,
}: FeuilleHeaderProps) {
  return (
    <View style={styles.header}>
      <View style={styles.headerLeft}>
        {logoParoisseUrl ? (
          <Image src={logoParoisseUrl} style={{ width: 50, height: 50 }} alt="" />
        ) : null}
      </View>

      <View style={styles.headerCenter}>
        <Text style={styles.paroisseTitle}>{paroisse.nom}</Text>
        <Text style={styles.paroisseSubtitle}>Ensemble paroissial Nîmes Sud-Ouest</Text>
        <Text style={styles.datesRange}>{formatSemaine(weekStart, weekEnd)}</Text>
      </View>

      <View style={styles.headerRight}>
        {logoDioceseUrl ? (
          <Image src={logoDioceseUrl} style={{ width: 44, height: 44 }} alt="" />
        ) : null}
      </View>
    </View>
  )
}
