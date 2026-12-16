/** Βοηθοί που ενώνουν δεδομένα και κανόνες για τις οθόνες Εβδομάδα και Μήνας. */
import { addDays, format, parseISO } from 'date-fns'
import { useMemo } from 'react'
import { useMembers, useOneDayWeeks, useRehearsals } from '../../data/hooks'
import { isOrange, type WeekBundles } from '../../domain/rules'
import type { DayKey, IsoDate, Member, OneDayWeek, RehearsalBundle } from '../../domain/types'
import { rehearsalDates, shiftWeek, toIso, weekStartOf } from '../../domain/week'
import type { PillVariant } from '../../ui/components'

export interface WeekModel {
  weekStart: IsoDate
  bundles: WeekBundles
  oneDay: ReadonlySet<string>
}

export function groupWeek(weekStart: IsoDate, bundles: RehearsalBundle[], oneDay: OneDayWeek[]): WeekModel {
  const dates = rehearsalDates(weekStart)
  const byDate = (d: IsoDate) => bundles.find((b) => b.rehearsal.date === d)
  return {
    weekStart,
    bundles: { tue: byDate(dates.tue), thu: byDate(dates.thu) },
    oneDay: new Set(oneDay.filter((o) => o.weekStart === weekStart).map((o) => o.memberId)),
  }
}

/** Οι πρόβες και οι δηλώσεις «μόνο μία μέρα» για μια σειρά εβδομάδων, με ένα αίτημα για καθένα. */
export function useWeeks(weekStarts: IsoDate[]) {
  // Το κλειδί (κείμενο) αλλάζει μόνο όταν αλλάζουν οι εβδομάδες, όχι σε κάθε νέο array.
  const key = weekStarts.join(',')
  const from = weekStarts[0]
  const to = toIso(addDays(parseISO(weekStarts[weekStarts.length - 1]), 6))
  const rehearsals = useRehearsals(from, to)
  const oneDay = useOneDayWeeks(from, to)
  const weeks = useMemo(
    () => key.split(',').map((w) => groupWeek(w, rehearsals.data ?? [], oneDay.data ?? [])),
    [key, rehearsals.data, oneDay.data],
  )
  return {
    weeks,
    isLoading: rehearsals.isLoading || oneDay.isLoading,
    error: rehearsals.error ?? oneDay.error,
  }
}

export function useMemberMap(): Map<string, Member> {
  const members = useMembers()
  return useMemo(() => new Map((members.data ?? []).map((m) => [m.id, m])), [members.data])
}

export function pillVariant(memberId: string, meId: string, orange: boolean): PillVariant {
  if (memberId === meId) return orange ? 'me-orange' : 'me'
  return orange ? 'orange' : 'normal'
}

export function orangeChecker(week: WeekModel) {
  return (memberId: string) => isOrange(memberId, week.bundles, week.oneDay)
}

/**
 * Ποια πρόβα δείχνουμε όταν ανοίγει η εφαρμογή:
 * Δευ–Τρί → Τρίτη αυτής της εβδομάδας, Τετ–Πέμ → Πέμπτη, Παρ–Κυρ → Τρίτη της επόμενης.
 */
export function defaultSelection(today: Date): { weekStart: IsoDate; day: DayKey } {
  const iso = Number(format(today, 'i'))
  const week = weekStartOf(today)
  if (iso <= 2) return { weekStart: week, day: 'tue' }
  if (iso <= 4) return { weekStart: week, day: 'thu' }
  return { weekStart: shiftWeek(week, 1), day: 'tue' }
}

export const isRehearsalDay = (today: Date) => {
  const iso = Number(format(today, 'i'))
  return iso === 2 || iso === 4
}
