import { addDays, addWeeks, format, isWithinInterval, parseISO, startOfWeek } from 'date-fns'
import { el } from 'date-fns/locale'
import { config, type Period } from '../config'
import type { DayKey, IsoDate } from './types'

export const toIso = (d: Date): IsoDate => format(d, 'yyyy-MM-dd')

/** Η Δευτέρα της εβδομάδας μιας ημερομηνίας. */
export function weekStartOf(date: Date | IsoDate): IsoDate {
  const d = typeof date === 'string' ? parseISO(date) : date
  return toIso(startOfWeek(d, { weekStartsOn: 1 }))
}

export function shiftWeek(weekStart: IsoDate, by: number): IsoDate {
  return toIso(addWeeks(parseISO(weekStart), by))
}

/** Οι ημερομηνίες πρόβας (Τρίτη, Πέμπτη) μιας εβδομάδας. */
export function rehearsalDates(weekStart: IsoDate): Record<DayKey, IsoDate> {
  const monday = parseISO(weekStart)
  return {
    tue: toIso(addDays(monday, config.rehearsalWeekdays.tue - 1)),
    thu: toIso(addDays(monday, config.rehearsalWeekdays.thu - 1)),
  }
}

/** Οι επόμενες `count` εβδομάδες, ξεκινώντας από αυτή που περιέχει το `today`. */
export function upcomingWeeks(today: Date | IsoDate, count = config.monthWeeks): IsoDate[] {
  const first = weekStartOf(today)
  return Array.from({ length: count }, (_, i) => shiftWeek(first, i))
}

/** Πρώτη και τελευταία μέρα (Δευτέρα–Κυριακή) για μια σειρά εβδομάδων. */
export function weeksRange(weekStarts: IsoDate[]): { from: IsoDate; to: IsoDate } {
  const first = weekStarts[0]
  const last = weekStarts[weekStarts.length - 1]
  return { from: first, to: toIso(addDays(parseISO(last), 6)) }
}

export function dayKeyOf(date: IsoDate): DayKey | null {
  const iso = Number(format(parseISO(date), 'i'))
  if (iso === config.rehearsalWeekdays.tue) return 'tue'
  if (iso === config.rehearsalWeekdays.thu) return 'thu'
  return null
}

/** Εμφανίζεται η επιλογή «μόνο μία μέρα» αυτή την εβδομάδα; (μόνο σε περιόδους όπως η εξεταστική) */
export function isOneDayOptionAvailable(
  weekStart: IsoDate,
  periods: readonly Period[] = config.oneDayPeriods,
): boolean {
  const monday = parseISO(weekStart)
  return periods.some((p) => isWithinInterval(monday, { start: parseISO(p.from), end: parseISO(p.to) }))
}

// ---- Μορφοποίηση στα ελληνικά ----

/** "12 Ιανουαρίου" */
export const formatLongDate = (date: IsoDate) => format(parseISO(date), 'd MMMM', { locale: el })

/** "12/1" */
export const formatShortDate = (date: IsoDate) => format(parseISO(date), 'd/M')

/** "11–17 Ιανουαρίου" ή "26 Ιανουαρίου – 1 Φεβρουαρίου" */
export function formatWeekLabel(weekStart: IsoDate): string {
  const start = parseISO(weekStart)
  const end = addDays(start, 6)
  if (start.getMonth() === end.getMonth()) {
    return `${format(start, 'd')}–${format(end, 'd MMMM', { locale: el })}`
  }
  return `${format(start, 'd MMMM', { locale: el })} – ${format(end, 'd MMMM', { locale: el })}`
}

export const DAY_LABEL: Record<DayKey, string> = { tue: 'Τρίτη', thu: 'Πέμπτη' }
export const DAY_SHORT: Record<DayKey, string> = { tue: 'Τρ', thu: 'Πε' }
