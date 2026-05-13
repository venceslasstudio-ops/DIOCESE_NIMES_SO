// @ts-nocheck
import { View, Text } from '@react-pdf/renderer'
import { styles } from '../styles'
import type { AnnonceFeuille } from '../data-loaders'

interface FeuilleSectionAnnoncesProps {
  annonces: AnnonceFeuille[]
  maxAnnonces: number
}

export function FeuilleSectionAnnonces({ annonces, maxAnnonces }: FeuilleSectionAnnoncesProps) {
  if (annonces.length === 0) {
    return (
      <View>
        <Text style={styles.sectionTitle}>Annonces de la semaine</Text>
        <Text style={styles.emptyText}>
          Aucune annonce cette semaine. Consultez l&apos;app pour les actualités au jour le jour.
        </Text>
      </View>
    )
  }

  const displayed = annonces.slice(0, maxAnnonces)
  const remaining = annonces.length - maxAnnonces

  return (
    <View>
      <Text style={styles.sectionTitle}>Annonces de la semaine</Text>
      {displayed.map((a, i) => (
        <View key={i} style={styles.annonceItem}>
          <Text style={styles.annonceTitle}>{a.titre}</Text>
          <Text style={styles.annonceExtrait}>{a.extrait}</Text>
        </View>
      ))}
      {remaining > 0 ? (
        <Text style={styles.captionText}>+ {remaining} annonces sur l&apos;app</Text>
      ) : null}
    </View>
  )
}
