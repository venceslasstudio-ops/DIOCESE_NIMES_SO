// @ts-nocheck
import { Document, Page, View, Text } from '@react-pdf/renderer'
import { FeuilleHeader } from './components/feuille-header'
import { FeuilleLiturgicalStrip } from './components/feuille-liturgical-strip'
import { FeuilleSectionHoraires } from './components/feuille-section-horaires'
import { FeuilleSectionConfessions } from './components/feuille-section-confessions'
import { FeuilleSectionLectures } from './components/feuille-section-lectures'
import { FeuilleSectionAnnonces } from './components/feuille-section-annonces'
import { FeuilleSectionEvenements } from './components/feuille-section-evenements'
import { FeuilleSectionVieParoisse } from './components/feuille-section-vie-paroisse'
import { FeuilleSectionIntentions } from './components/feuille-section-intentions'
import { FeuilleFooter } from './components/feuille-footer'
import { styles } from './styles'
import type {
  HoraireEntry,
  AnnonceFeuille,
  EvenementFeuille,
  VieParoisseFeuille,
  IntentionFeuille,
  LectureRef,
  LiturgicalInfo,
} from './data-loaders'
import type { Paroisse } from '@/payload-types'

export interface FeuilleDocumentData {
  paroisse: Paroisse
  paroisseSlug: string
  weekStart: string
  weekEnd: string
  generatedAt: string
  liturgicalInfo: LiturgicalInfo
  horaires: HoraireEntry[]
  confessions?: string
  adoration?: string
  chapelet?: string
  lectures: LectureRef[]
  evangileExtrait?: string
  annonces: AnnonceFeuille[]
  maxAnnonces: number
  evenements: EvenementFeuille[]
  vieParoisse: VieParoisseFeuille[]
  intentions: IntentionFeuille[]
  logoParoisseUrl?: string | null
  logoDioceseUrl?: string | null
  qrDataUrl?: string | null
  siteUrl: string
}

export function FeuilleParoissialeDocument(data: FeuilleDocumentData) {
  const {
    paroisse,
    paroisseSlug,
    weekStart,
    weekEnd,
    generatedAt,
    liturgicalInfo,
    horaires,
    confessions,
    adoration,
    chapelet,
    lectures,
    evangileExtrait,
    annonces,
    maxAnnonces,
    evenements,
    vieParoisse,
    intentions,
    logoParoisseUrl,
    logoDioceseUrl,
    qrDataUrl,
    siteUrl,
  } = data

  const hasContent =
    annonces.length > 0 ||
    evenements.length > 0 ||
    vieParoisse.length > 0 ||
    intentions.length > 0 ||
    horaires.length > 0 ||
    lectures.length > 0

  return (
    <Document
      title={`Feuille paroissiale — ${paroisse.nom}`}
      author={`Paroisse ${paroisse.nom}`}
      subject={`Feuille paroissiale semaine du ${weekStart}`}
      keywords={`feuille paroissiale, ${paroisseSlug}, catholique, Nîmes`}
      language="fr-FR"
      creationDate={new Date(weekStart)}
    >
      <Page size="A4" style={styles.page}>
        {/* En-tête */}
        <FeuilleHeader
          paroisse={paroisse}
          weekStart={weekStart}
          weekEnd={weekEnd}
          logoParoisseUrl={logoParoisseUrl}
          logoDioceseUrl={logoDioceseUrl}
        />

        {/* Bandeau liturgique */}
        <FeuilleLiturgicalStrip info={liturgicalInfo} />

        {/* Colonnes */}
        <View style={styles.columns}>
          {/* Colonne gauche */}
          <View style={styles.column}>
            <FeuilleSectionHoraires horaires={horaires} />
            <FeuilleSectionConfessions
              confession={confessions}
              adoration={adoration}
              chapelet={chapelet}
            />
            <FeuilleSectionLectures references={lectures} evangileExtrait={evangileExtrait} />
          </View>

          {/* Colonne droite */}
          <View style={styles.column}>
            <FeuilleSectionAnnonces annonces={annonces} maxAnnonces={maxAnnonces} />
            <FeuilleSectionEvenements evenements={evenements} />
          </View>
        </View>

        {/* Bandeau bas */}
        {vieParoisse.length > 0 ? <FeuilleSectionVieParoisse items={vieParoisse} /> : null}

        {intentions.length > 0 ? <FeuilleSectionIntentions intentions={intentions} /> : null}

        {!hasContent ? (
          <View style={{ marginTop: 20, alignItems: 'center' }}>
            <Text style={styles.emptyText}>Aucun contenu pastoral cette semaine</Text>
          </View>
        ) : null}

        {/* Pied de page */}
        <FeuilleFooter
          paroisseNom={paroisse.nom}
          paroisseSlug={paroisseSlug}
          weekStart={weekStart}
          generatedAt={generatedAt}
          qrDataUrl={qrDataUrl}
          siteUrl={siteUrl}
        />
      </Page>
    </Document>
  )
}
