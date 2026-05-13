// @ts-nocheck
import { View, Text } from '@react-pdf/renderer'
import { styles } from '../styles'
import type { LiturgicalInfo } from '../data-loaders'

interface FeuilleLiturgicalStripProps {
  info: LiturgicalInfo
}

export function FeuilleLiturgicalStrip({ info }: FeuilleLiturgicalStripProps) {
  return (
    <View style={styles.liturgicalStrip}>
      <Text style={styles.liturgicalText}>
        {info.nomDimanche} — Couleur : {info.couleur.toLowerCase()}
      </Text>
    </View>
  )
}
