export function getInitiales(nom: string): string {
  return nom
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
}

export function getAvatarColor(nom: string): string {
  const colors = ['#7A4D08', '#33567F', '#7E3F63', '#93312F', '#3A5F44', '#08294A']
  const hash = nom.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0)
  return colors[hash % colors.length] ?? '#7A8E9E'
}
