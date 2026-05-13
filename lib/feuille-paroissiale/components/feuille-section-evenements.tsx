// @ts-nocheck
import { View, Text } from '@react-pdf/renderer'
import { styles } from '../styles'
import type { EvenementFeuille } from '../data-loaders'

interface FeuilleSectionEvenementsProps {
  evenements: EvenementFeuille[]
}

export function FeuilleSectionEvenements({ evenements }: FeuilleSectionEvenementsProps) {
  if (evenements.length === 0) return null

  return (
    <View>
      <Text style={styles.sectionTitle}>Événements à venir</Text>
      {evenements.map((e, i) => (
        <View key={i} style={styles.eventItem}>
          <Text style={styles.eventDate}>{e.date}</Text>
          <Text style={styles.eventTitle}>{e.titre}</Text>
          <Text style={styles.eventMeta}>
            {e.heure}
            {e.lieu ? ` — ${e.lieu}` : ''}
          </Text>
        </View>
      ))}
    </View>
  )
}
