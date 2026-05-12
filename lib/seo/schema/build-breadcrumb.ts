export interface BreadcrumbItem {
  name: string
  item: string
}

interface BreadcrumbListItem {
  '@type': 'ListItem'
  position: number
  name: string
  item: string
}

export interface BreadcrumbList {
  '@context': string
  '@type': 'BreadcrumbList'
  itemListElement: BreadcrumbListItem[]
}

export function buildBreadcrumb(items: BreadcrumbItem[]): BreadcrumbList {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.item,
    })),
  }
}
