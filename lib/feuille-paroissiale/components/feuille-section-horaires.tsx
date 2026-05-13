// @ts-nocheck
import { View, Text } from '@react-pdf/renderer'
import { styles } from '../styles'
import type { HoraireEntry } from '../data-loaders'

interface FeuilleSectionHorairesProps {
  horaires: HoraireEntry[]
}

const JOUR_LABELS: Record<string, string> = {
  lundi: 'Lun.',
  mardi: 'Mar.',
  mercredi: 'Mer.',
  jeudi: 'Jeu.',
  vendredi: 'Ven.',
  samedi: 'Sam.',
  dimanche: 'Dim.',
}

export function FeuilleSectionHoraires({ horaires }: FeuilleSectionHorairesProps) {
  if (horaires.length === 0) {
    return (
      <View>
        <Text style={styles.sectionTitle}>Horaires des messes</Text>
        <Text style={styles.emptyText}>
          Horaires temporairement suspendus — voir nimes-sud.catholique.fr.
        </Text>
      </View>
    )
  }

  return (
    <View>
      <Text style={styles.sectionTitle}>Horaires des messes</Text>
      {horaires.map((h, i) => (
        <View key={i} style={styles.tableRow}>
          <Text style={styles.tableCellDay}>{JOUR_LABELS[h.jour.toLowerCase()] ?? h.jour}</Text>
          <Text style={styles.tableCellTime}>{h.heure}</Text>
          {h.lieu ? <Text style={styles.tableCellPlace}>{h.lieu}</Text> : null}
        </View>
      ))}
    </View>
  )
}
