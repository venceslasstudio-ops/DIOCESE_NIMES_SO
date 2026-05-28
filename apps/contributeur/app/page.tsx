export const dynamic = 'force-dynamic'

export default function HomePage() {
  return (
    <main
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        padding: '2rem',
        textAlign: 'center',
        gap: '1rem',
      }}
    >
      <div className="micro" style={{ color: 'var(--c-sage)' }}>
        Espace contributeur
      </div>
      <h1
        className="display"
        style={{
          fontSize: 'clamp(2rem, 6vw, 3.5rem)',
          color: 'var(--c-primary)',
        }}
      >
        Diocèse Nîmes Sud-Ouest
      </h1>
      <p className="body-md" style={{ maxWidth: 520, opacity: 0.75 }}>
        Scaffolding initial du panneau d&apos;administration. Les 32 écrans sont en cours
        d&apos;implémentation à partir du design Claude Design.
      </p>
      <div className="chip" style={{ marginTop: '1rem' }}>
        Walking skeleton · CF Workers Free
      </div>
    </main>
  )
}
