// @ts-nocheck
import { View, Text } from '@react-pdf/renderer'
import { styles } from '../styles'
import type { IntentionFeuille } from '../data-loaders'

interface FeuilleSectionIntentionsProps {
  intentions: IntentionFeuille[]
}

export function FeuilleSectionIntentions({ intentions }: FeuilleSectionIntentionsProps) {
  if (intentions.length === 0) return null

  return (
    <View>
      <Text style={styles.sectionTitle}>Intentions de prière</Text>
      {intentions.map((int, i) => (
        <View key={i} style={styles.intentionItem}>
          <Text style={styles.intentionText}>« {int.texte} »</Text>
          <Text style={styles.intentionAuthor}>— {int.auteur}</Text>
        </View>
      ))}
    </View>
  )
}
