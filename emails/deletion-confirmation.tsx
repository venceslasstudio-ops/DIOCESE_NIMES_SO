import { Html, Body, Container, Text, Button } from '@react-email/components'

export default function DeletionConfirmationEmail({ token }: { token: string }) {
  const confirmUrl = `${process.env.NEXT_PUBLIC_SITE_URL ?? ''}/api/account/delete/confirm?t=${token}`
  return (
    <Html>
      <Body style={{ fontFamily: 'sans-serif', padding: 20 }}>
        <Container>
          <Text style={{ fontSize: 18, fontWeight: 'bold', color: '#dc2626' }}>
            Confirmation de suppression du compte
          </Text>
          <Text>
            Tu as demandé la suppression de ton compte. Clique sur le lien ci-dessous pour
            confirmer. Après confirmation, ton compte sera supprimé dans 30 jours (tu pourras
            annuler à tout moment).
          </Text>
          <Button
            href={confirmUrl}
            style={{
              backgroundColor: '#dc2626',
              color: '#fff',
              padding: '12px 20px',
              borderRadius: 6,
            }}
          >
            Confirmer la suppression
          </Button>
          <Text style={{ fontSize: 12, color: '#666' }}>
            {"Ce lien expire dans 24h. Si tu n'as pas fait cette demande, ignore cet email."}
          </Text>
        </Container>
      </Body>
    </Html>
  )
}
