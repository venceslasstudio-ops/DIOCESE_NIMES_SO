/**
 * Types Schema.org simplifiés (sans schema-dts installé).
 * On utilise des Records pour la flexibilité tout en gardant une structure cohérente.
 */

export interface SchemaOrgBase {
  '@context': 'https://schema.org'
  '@type': string | string[]
}

export type WithSchemaContext<T> = T & SchemaOrgBase
