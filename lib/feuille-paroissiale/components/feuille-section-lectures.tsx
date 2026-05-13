// @ts-nocheck
import { View, Text } from '@react-pdf/renderer'
import { styles } from '../styles'
import type { LectureRef } from '../data-loaders'

interface FeuilleSectionLecturesProps {
  references: LectureRef[]
  evangileExtrait?: string
}

export function FeuilleSectionLectures({
  references,
  evangileExtrait: _evangileExtrait,
}: FeuilleSectionLecturesProps) {
  if (references.length === 0) {
    return (
      <View>
        <Text style={styles.sectionTitle}>Lectures du dimanche</Text>
        <Text style={styles.emptyText}>Lectures à consulter sur aelf.org</Text>
      </View>
    )
  }

  return (
    <View>
      <Text style={styles.sectionTitle}>Lectures du dimanche</Text>
      {references.map((lecture, i) => (
        <View key={i} style={{ marginBottom: 1 }}>
          <Text style={styles.lectureRef}>
            {lecture.type} : {lecture.reference}
          </Text>
          {lecture.texteCourt ? (
            <Text style={styles.lectureText}>« {lecture.texteCourt} »</Text>
          ) : null}
        </View>
      ))}
    </View>
  )
}
