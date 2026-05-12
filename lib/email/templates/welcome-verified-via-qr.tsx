import * as React from 'react'
import {
  Body,
  Container,
  Head,
  Heading,
  Html,
  Preview,
  Section,
  Text,
} from '@react-email/components'

interface Props {
  userName: string
  paroisseNom: string
  eventLabel: string
  baseUrl: string
}

export default function WelcomeVerifiedViaQrEmail({
  userName,
  paroisseNom,
  eventLabel,
  baseUrl,
}: Props) {
  return (
    <Html lang="fr">
      <Head />
      <Preview>Bienvenue dans la communauté vérifiée !</Preview>
      <Body
        style={{
          backgroundColor: '#f9f7f4',
          fontFamily: 'Georgia, serif',
          margin: 0,
        }}
      >
        <Container
          style={{
            maxWidth: '600px',
            margin: '40px auto',
            backgroundColor: '#ffffff',
            borderRadius: '8px',
            overflow: 'hidden',
            padding: '32px 40px',
          }}
        >
          <Section>
            <Heading
              as="h1"
              style={{
                fontFamily: 'Georgia, serif',
                color: '#1a1a1a',
                fontSize: '22px',
                marginTop: 0,
              }}
            >
              Bienvenue dans la communauté vérifiée !
            </Heading>
            <Text style={{ color: '#555', fontSize: '16px', lineHeight: '1.6' }}>
              Bonjour {userName},
            </Text>
            <Text style={{ color: '#555', fontSize: '16px', lineHeight: '1.6' }}>
              Tu es maintenant membre vérifié de {paroisseNom} via l&apos;événement « {eventLabel}{' '}
              ».
            </Text>
            <Text style={{ color: '#555', fontSize: '16px', lineHeight: '1.6' }}>
              Tu peux désormais :
            </Text>
            <ul style={{ color: '#555', fontSize: '16px', lineHeight: '1.6' }}>
              <li>Commenter et réagir aux contenus</li>
              <li>Soumettre des intentions de prière publiques</li>
              <li>T&apos;inscrire aux événements</li>
              <li>Recevoir et envoyer des messages privés</li>
              <li>Prendre des missions de bénévolat</li>
            </ul>
            <Text style={{ color: '#555', fontSize: '16px', lineHeight: '1.6' }}>
              Découvre toutes les fonctionnalités sur{' '}
              <a href={`${baseUrl}/parametres/verification`} style={{ color: '#7A9E7E' }}>
                ta page de vérification
              </a>
              .
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  )
}
