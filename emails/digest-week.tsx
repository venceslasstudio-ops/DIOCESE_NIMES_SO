import { Body, Container, Head, Heading, Hr, Html, Preview, Text } from '@react-email/components'

/**
 * Placeholder — finalisé en story 5.5 (digest hebdomadaire).
 * Les props seront enrichies avec les événements, annonces, etc.
 */
interface DigestWeekEmailProps {
  userName: string
  weekLabel: string
}

export const DigestWeekEmail = ({ userName, weekLabel }: DigestWeekEmailProps) => (
  <Html lang="fr">
    <Head />
    <Preview>Résumé de la semaine — {weekLabel}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Heading style={heading}>Résumé de la semaine — {weekLabel}</Heading>
        <Text style={paragraph}>Bonjour {userName},</Text>
        <Text style={paragraph}>
          Voici le résumé des événements et annonces de vos paroisses cette semaine.
        </Text>
        <Text style={placeholder}>[Contenu dynamique — story 5.5]</Text>
        <Hr style={hr} />
        <Text style={footer}>Paroisse Nîmes Sud-Ouest — nimes-sud.catholique.fr</Text>
      </Container>
    </Body>
  </Html>
)

export default DigestWeekEmail

const main: React.CSSProperties = { backgroundColor: '#f8f6f0', fontFamily: 'Georgia, serif' }
const container: React.CSSProperties = {
  margin: '0 auto',
  padding: '40px 20px',
  maxWidth: '560px',
}
const heading: React.CSSProperties = {
  color: '#3b3028',
  fontSize: '22px',
  fontWeight: '600',
  marginBottom: '24px',
}
const paragraph: React.CSSProperties = {
  color: '#4a3f34',
  fontSize: '16px',
  lineHeight: '1.6',
  margin: '12px 0',
}
const placeholder: React.CSSProperties = {
  color: '#9e9080',
  fontSize: '14px',
  fontStyle: 'italic',
  border: '1px dashed #d9d0c4',
  padding: '16px',
  borderRadius: '4px',
  margin: '16px 0',
}
const hr: React.CSSProperties = { borderColor: '#d9d0c4', margin: '32px 0 16px' }
const footer: React.CSSProperties = { color: '#9e9080', fontSize: '12px', textAlign: 'center' }
