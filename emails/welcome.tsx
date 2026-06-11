import {
  Body,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Preview,
  Section,
  Text,
} from '@react-email/components'

interface WelcomeEmailProps {
  userName: string
  paroisseNom?: string
}

export const WelcomeEmail = ({ userName, paroisseNom }: WelcomeEmailProps) => (
  <Html lang="fr">
    <Head />
    <Preview>Bienvenue dans la communauté paroissiale !</Preview>
    <Body style={main}>
      <Container style={container}>
        <Section style={logoSection}>
          <Text style={cross}>✝</Text>
        </Section>
        <Heading style={heading}>Bienvenue, {userName} !</Heading>
        <Text style={paragraph}>
          Votre compte est désormais créé sur la plateforme des paroisses de l&apos;ensemble Nîmes
          Sud-Ouest{paroisseNom ? ` (${paroisseNom})` : ''}.
        </Text>
        <Text style={paragraph}>Vous pouvez maintenant :</Text>
        <Text style={listItem}>• Suivre les annonces et événements de votre paroisse</Text>
        <Text style={listItem}>• Retrouver les lectures du jour et les homélies</Text>
        <Text style={listItem}>• Rejoindre des groupes et proposer vos intentions de prière</Text>
        <Hr style={hr} />
        <Text style={footer}>Paroisse Nîmes Sud-Ouest — nimes-sud.catholique.fr</Text>
      </Container>
    </Body>
  </Html>
)

export default WelcomeEmail

const main: React.CSSProperties = { backgroundColor: '#f8f6f0', fontFamily: 'Georgia, serif' }
const container: React.CSSProperties = {
  margin: '0 auto',
  padding: '40px 20px',
  maxWidth: '560px',
}
const logoSection: React.CSSProperties = { textAlign: 'center', marginBottom: '8px' }
const cross: React.CSSProperties = { fontSize: '32px', color: '#08294A' }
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
const listItem: React.CSSProperties = {
  color: '#4a3f34',
  fontSize: '15px',
  lineHeight: '1.6',
  margin: '4px 0 4px 16px',
}
const hr: React.CSSProperties = { borderColor: '#d9d0c4', margin: '32px 0 16px' }
const footer: React.CSSProperties = { color: '#9e9080', fontSize: '12px', textAlign: 'center' }
