import { Body, Container, Head, Heading, Hr, Html, Preview, Text } from '@react-email/components'
import * as React from 'react'

interface ModerationSuspensionProps {
  reason: string
  durationHours: number
}

export const ModerationSuspensionEmail = ({ reason, durationHours }: ModerationSuspensionProps) => (
  <Html>
    <Head />
    <Preview>Suspension temporaire de votre compte</Preview>
    <Body style={main}>
      <Container style={container}>
        <Heading style={h1}>Suspension temporaire de votre compte</Heading>
        <Text style={text}>Bonjour,</Text>
        <Text style={text}>
          Votre compte a été temporairement suspendu par notre équipe de modération.
        </Text>
        <Text style={text}>
          <strong>Durée :</strong> {durationHours} heure{durationHours > 1 ? 's' : ''}
        </Text>
        <Text style={text}>
          <strong>Motif :</strong>
        </Text>
        <Text style={reasonBox}>{reason}</Text>
        <Text style={text}>
          Pendant cette période, vous pouvez consulter le site mais ne pouvez pas publier de
          contenus (commentaires, annonces, messages).
        </Text>
        <Text style={text}>
          Si vous estimez cette décision injustifiée, vous pouvez contacter un administrateur.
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

const reasonBox = {
  ...text,
  padding: '16px',
  backgroundColor: '#fef2f2',
  borderRadius: '6px',
  borderLeft: '4px solid #dc2626',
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

export default ModerationSuspensionEmail
