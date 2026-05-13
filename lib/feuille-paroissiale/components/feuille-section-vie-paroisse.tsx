// @ts-nocheck
import { View, Text } from '@react-pdf/renderer'
import { styles } from '../styles'
import type { VieParoisseFeuille } from '../data-loaders'

interface FeuilleSectionVieParoisseProps {
  items: VieParoisseFeuille[]
}

export function FeuilleSectionVieParoisse({ items }: FeuilleSectionVieParoisseProps) {
  if (items.length === 0) return null

  return (
    <View>
      <Text style={styles.sectionTitle}>Vie paroissiale</Text>
      {items.map((v, i) => (
        <View key={i} style={styles.vieItem}>
          <Text style={styles.vieType}>{v.type}</Text>
          <Text style={styles.vieName}>
            {v.nom} — {v.date}
          </Text>
        </View>
      ))}
    </View>
  )
}
