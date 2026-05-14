import { Html, Body, Container, Text, Button, Link } from '@react-email/components'

export default function LegalUpdateEmail({
  userName,
  docs,
  cguVersion,
  confVersion,
  cguNotes,
  confNotes,
}: {
  userName: string
  docs: ('cgu' | 'conf')[]
  cguVersion: string
  confVersion: string
  cguNotes: string
  confNotes: string
}) {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://nimes-sud.catholique.fr'
  const reacceptUrl = `${siteUrl}/onboarding/legal-update`

  const docLabels: Record<string, string> = {
    cgu: "Conditions Générales d'Utilisation",
    conf: 'Politique de confidentialité',
  }

  return (
    <Html>
      <Body style={{ fontFamily: 'sans-serif', padding: 20, color: '#1a1a1a' }}>
        <Container>
          <Text style={{ fontSize: 18, fontWeight: 'bold' }}>Mise à jour de nos conditions</Text>

          <Text>Bonjour {userName},</Text>

          <Text>
            Nos documents légaux ont évolué. Nous avons procédé à une mise à jour majeure
            (changement de version majeure). Veuillez les revalider pour continuer à utiliser
            Paroisse Nîmes Sud-Ouest.
          </Text>

          {docs.map((doc) => (
            <div key={doc}>
              <Text style={{ fontWeight: 'bold' }}>
                {docLabels[doc] ?? doc} — version {doc === 'cgu' ? cguVersion : confVersion}
              </Text>
              {doc === 'cgu' && cguNotes ? (
                <Text style={{ fontSize: 13, color: '#555' }}>{cguNotes}</Text>
              ) : null}
              {doc === 'conf' && confNotes ? (
                <Text style={{ fontSize: 13, color: '#555' }}>{confNotes}</Text>
              ) : null}
            </div>
          ))}

          <Button
            href={reacceptUrl}
            style={{
              backgroundColor: '#166534',
              color: '#fff',
              padding: '12px 20px',
              borderRadius: 6,
              marginTop: 16,
            }}
          >
            Revalider mes consentements
          </Button>

          <Text style={{ fontSize: 12, color: '#666', marginTop: 24 }}>
            Si vous refusez ces nouvelles conditions, vous pouvez{' '}
            <Link href={`${siteUrl}/parametres/compte/supprimer`}>supprimer votre compte</Link>. Ce
            lien de revalidation est valide indéfiniment — vous pouvez le consulter quand vous le
            souhaitez.
          </Text>

          <Text style={{ fontSize: 11, color: '#999', marginTop: 24 }}>
            Paroisses Nîmes Sud-Ouest — Diocèse de Nîmes
          </Text>
        </Container>
      </Body>
    </Html>
  )
}
