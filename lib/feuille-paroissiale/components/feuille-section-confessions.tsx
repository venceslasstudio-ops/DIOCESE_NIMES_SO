// @ts-nocheck
import { View, Text } from '@react-pdf/renderer'
import { styles } from '../styles'

interface FeuilleSectionConfessionsProps {
  confession?: string
  adoration?: string
  chapelet?: string
}

export function FeuilleSectionConfessions({
  confession,
  adoration,
  chapelet,
}: FeuilleSectionConfessionsProps) {
  if (!confession && !adoration && !chapelet) return null

  return (
    <View>
      <Text style={styles.sectionTitle}>Vie spirituelle</Text>
      {confession ? <Text style={styles.captionText}>Confessions : {confession}</Text> : null}
      {adoration ? <Text style={styles.captionText}>Adoration : {adoration}</Text> : null}
      {chapelet ? <Text style={styles.captionText}>Chapelet : {chapelet}</Text> : null}
    </View>
  )
}
