import type { EvenementOccurrence } from './expand-rrule'

export interface GroupedOccurrences {
  dateKey: string
  date: Date
  occurrences: EvenementOccurrence[]
}

export function groupOccurrencesByDay(occurrences: EvenementOccurrence[]): GroupedOccurrences[] {
  const groups = new Map<string, GroupedOccurrences>()

  for (const occurrence of occurrences) {
    const d = occurrence.dateDebut
    const dateKey = `${String(d.getFullYear())}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

    let group = groups.get(dateKey)
    if (!group) {
      group = {
        dateKey,
        date: new Date(d.getFullYear(), d.getMonth(), d.getDate()),
        occurrences: [],
      }
      groups.set(dateKey, group)
    }
    group.occurrences.push(occurrence)
  }

  // Convert map to array and sort by date
  return Array.from(groups.values()).sort((a, b) => a.date.getTime() - b.date.getTime())
}
