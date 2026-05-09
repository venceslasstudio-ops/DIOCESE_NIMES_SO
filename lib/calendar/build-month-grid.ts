import { startOfMonth, endOfMonth, startOfWeek, endOfWeek, eachDayOfInterval } from 'date-fns'
import { fr } from 'date-fns/locale'

export interface CalendarCell {
  date: Date
  isCurrentMonth: boolean
  isToday: boolean
}

export function buildMonthGrid(year: number, month: number): CalendarCell[][] {
  const monthStart = startOfMonth(new Date(year, month - 1))
  const monthEnd = endOfMonth(monthStart)
  const gridStart = startOfWeek(monthStart, { locale: fr, weekStartsOn: 1 })
  const gridEnd = endOfWeek(monthEnd, { locale: fr, weekStartsOn: 1 })
  const today = new Date()

  const days = eachDayOfInterval({ start: gridStart, end: gridEnd })
  const weeks: CalendarCell[][] = []
  for (let i = 0; i < days.length; i += 7) {
    weeks.push(
      days.slice(i, i + 7).map((date) => ({
        date,
        isCurrentMonth: date.getMonth() === month - 1,
        isToday: date.toDateString() === today.toDateString(),
      })),
    )
  }
  return weeks
}
