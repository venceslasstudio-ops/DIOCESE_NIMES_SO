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
import * as React from 'react'

interface ModerationResultNotificationProps {
  statut: string
  noteModerateur?: string
}

export const ModerationResultNotification = ({
  statut,
  noteModerateur,
}: ModerationResultNotificationProps) => {
  const isResolu = statut === 'resolu'

  return (
    <Html>
      <Head />
      <Preview>Suite à votre signalement de modération</Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={h1}>Suite à votre signalement</Heading>
          <Text style={text}>Bonjour,</Text>
          <Text style={text}>
            Vous avez récemment signalé un contenu sur notre plateforme. Nous vous remercions pour
            votre vigilance.
          </Text>
          <Text style={text}>
            Notre équipe de modération a examiné votre signalement. Son statut est désormais :{' '}
            <strong>
              {isResolu
                ? 'Résolu (le contenu a été modéré)'
                : 'Rejeté (le contenu a été jugé conforme)'}
            </strong>
            .
          </Text>

          {noteModerateur ? (
            <Section style={noteSection}>
              <Text style={noteTitle}>Note de l&apos;équipe de modération :</Text>
              <Text style={noteContent}>{noteModerateur}</Text>
            </Section>
          ) : null}

          <Text style={text}>
            Merci de contribuer à faire de notre plateforme un espace bienveillant.
          </Text>

          <Hr style={hr} />
          <Text style={footer}>
            L&apos;équipe de modération
            <br />
            Diocèse de Nîmes — Ensemble paroissial Nîmes Sud-Ouest
          </Text>
        </Container>
      </Body>
    </Html>
  )
}

const main = {
  backgroundColor: '#f6f9f6',
  fontFamily:
    '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Oxygen-Sans,Ubuntu,Cantarell,"Helvetica Neue",sans-serif',
}

const container = {
  margin: '0 auto',
  padding: '20px 0 48px',
  width: '580px',
}

const h1 = {
  color: '#1a1a1a',
  fontSize: '24px',
  fontWeight: '600',
  lineHeight: '1.25',
  padding: '0',
  margin: '0 0 24px',
}

const text = {
  color: '#4a4a4a',
  fontSize: '16px',
  lineHeight: '24px',
  margin: '0 0 16px',
}

const noteSection = {
  padding: '16px',
  backgroundColor: '#f0fdf4', // light green or gray depending on status, keeping simple
  borderRadius: '6px',
  borderLeft: '4px solid #16a34a',
  margin: '24px 0',
}

const noteTitle = {
  color: '#166534',
  fontSize: '14px',
  fontWeight: '600',
  margin: '0 0 8px',
}

const noteContent = {
  color: '#14532d',
  fontSize: '14px',
  lineHeight: '20px',
  margin: '0',
  fontStyle: 'italic',
}

const hr = {
  borderColor: '#e2e8f0',
  margin: '32px 0',
}

const footer = {
  color: '#8c8c8c',
  fontSize: '14px',
  lineHeight: '22px',
}

export default ModerationResultNotification
