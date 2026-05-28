import Link from 'next/link'

export default function ParoisseNotFound() {
  return (
    <div
      style={{
        padding: '48px 24px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 16,
        textAlign: 'center',
      }}
    >
      <h1 style={{ fontFamily: 'var(--ff-display)', fontSize: 28, fontWeight: 600 }}>
        Paroisse introuvable
      </h1>
      <p style={{ color: 'var(--c-text-muted)', maxWidth: 380 }}>
        Cette paroisse n&apos;existe pas dans notre ensemble. Vérifiez l&apos;URL ou retournez à
        l&apos;accueil pour explorer les paroisses disponibles.
      </p>
      <Link href="/" className="btn btn-primary">
        Retour à l&apos;accueil
      </Link>
    </div>
  )
}
