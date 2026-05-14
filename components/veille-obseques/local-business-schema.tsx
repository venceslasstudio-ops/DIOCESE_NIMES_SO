interface LocalBusinessSchemaProps {
  name: string
  description: string
  telephone: string
  url: string
}

export function LocalBusinessSchema({
  name,
  description,
  telephone,
  url,
}: LocalBusinessSchemaProps) {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    name,
    telephone,
    openingHours: 'Mo-Su 00:00-23:59',
    url,
    areaServed: 'Nîmes Sud-Ouest',
    description,
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  )
}
