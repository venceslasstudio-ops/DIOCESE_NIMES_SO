import {
  Body,
  Button,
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

interface ModerationTicketNotificationProps {
  type: string
  motif: string
  ticketId: string
  targetUrl: string
}

export const ModerationTicketNotification = ({
  type,
  motif,
  ticketId,
  targetUrl,
}: ModerationTicketNotificationProps) => (
  <Html>
    <Head />
    <Preview>
      Nouveau signalement : {type} — motif : {motif}
    </Preview>
    <Body style={main}>
      <Container style={container}>
        <Heading style={h1}>Nouveau signalement de modération</Heading>
        <Text style={text}>Un nouveau signalement a été créé sur la plateforme.</Text>
        <Section style={section}>
          <Text style={text}>
            <strong>Type de contenu :</strong> {type}
          </Text>
          <Text style={text}>
            <strong>Motif :</strong> {motif}
          </Text>
        </Section>
        <Section style={btnContainer}>
          <Button
            style={button}
            href={`https://nimes-sud.catholique.fr/admin/collections/moderation-tickets/${ticketId}`}
          >
            Voir le ticket dans l&apos;administration
          </Button>
        </Section>
        <Section style={btnContainer}>
          <Button style={buttonOutline} href={targetUrl}>
            Voir le contenu signalé
          </Button>
        </Section>
        <Hr style={hr} />
        <Text style={footer}>Diocèse de Nîmes — Ensemble paroissial Nîmes Sud-Ouest</Text>
      </Container>
    </Body>
  </Html>
)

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

const section = {
  padding: '24px',
  backgroundColor: '#ffffff',
  borderRadius: '8px',
  border: '1px solid #e2e8f0',
  margin: '24px 0',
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

const btnContainer = {
  textAlign: 'center' as const,
  marginBottom: '16px',
}

const button = {
  backgroundColor: '#16a34a',
  borderRadius: '6px',
  color: '#fff',
  fontSize: '16px',
  fontWeight: '600',
  textDecoration: 'none',
  textAlign: 'center' as const,
  display: 'inline-block',
  padding: '12px 24px',
}

const buttonOutline = {
  backgroundColor: 'transparent',
  borderRadius: '6px',
  color: '#16a34a',
  border: '2px solid #16a34a',
  fontSize: '16px',
  fontWeight: '600',
  textDecoration: 'none',
  textAlign: 'center' as const,
  display: 'inline-block',
  padding: '12px 24px',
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

export default ModerationTicketNotification
