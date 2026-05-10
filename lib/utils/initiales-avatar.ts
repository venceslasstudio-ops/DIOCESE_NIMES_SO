export function getInitiales(nom: string): string {
  return nom
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
}

export function getAvatarColor(nom: string): string {
  const colors = ['#7A9E7E', '#9E7A7A', '#7A8E9E', '#9E9A7A', '#8E7A9E', '#7A9E9E']
  const hash = nom.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0)
  return colors[hash % colors.length] ?? '#7A8E9E'
}
