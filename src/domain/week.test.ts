import { describe, expect, it } from 'vitest'
import {
  dayKeyOf,
  formatLongDate,
  formatWeekLabel,
  isOneDayOptionAvailable,
  rehearsalDates,
  shiftWeek,
  upcomingWeeks,
  weekStartOf,
  weeksRange,
} from './week'

describe('weeks', () => {
  it('starts weeks on Monday', () => {
    expect(weekStartOf('2027-01-14')).toBe('2027-01-11') // Πέμπτη → Δευτέρα
    expect(weekStartOf('2027-01-17')).toBe('2027-01-11') // Κυριακή → ίδια εβδομάδα
    expect(weekStartOf('2027-01-18')).toBe('2027-01-18')
  })

  it('finds Tuesday and Thursday of a week', () => {
    expect(rehearsalDates('2027-01-11')).toEqual({ tue: '2027-01-12', thu: '2027-01-14' })
    expect(dayKeyOf('2027-01-12')).toBe('tue')
    expect(dayKeyOf('2027-01-14')).toBe('thu')
    expect(dayKeyOf('2027-01-13')).toBeNull()
  })

  it('lists the next 4 weeks from the current one', () => {
    expect(upcomingWeeks('2027-01-13', 4)).toEqual(['2027-01-11', '2027-01-18', '2027-01-25', '2027-02-01'])
    expect(weeksRange(upcomingWeeks('2027-01-13', 4))).toEqual({ from: '2027-01-11', to: '2027-02-07' })
    expect(shiftWeek('2027-01-11', -1)).toBe('2027-01-04')
  })

  it('formats Greek labels', () => {
    expect(formatLongDate('2027-01-12')).toBe('12 Ιανουαρίου')
    expect(formatWeekLabel('2027-01-11')).toBe('11–17 Ιανουαρίου')
    expect(formatWeekLabel('2027-01-25')).toBe('25–31 Ιανουαρίου')
    expect(formatWeekLabel('2027-02-22')).toBe('22–28 Φεβρουαρίου')
    expect(formatWeekLabel('2027-03-29')).toBe('29 Μαρτίου – 4 Απριλίου')
  })
})

describe('one-day option (exam period only)', () => {
  const periods = [{ label: 'Εξεταστική', from: '2026-12-01', to: '2027-02-15' }]

  it('is available for weeks starting inside the period', () => {
    expect(isOneDayOptionAvailable('2027-01-11', periods)).toBe(true)
    expect(isOneDayOptionAvailable('2027-02-15', periods)).toBe(true)
  })

  it('is hidden after mid-February', () => {
    expect(isOneDayOptionAvailable('2027-02-22', periods)).toBe(false)
    expect(isOneDayOptionAvailable('2027-03-01', periods)).toBe(false)
  })

  it('is hidden when there is no period', () => {
    expect(isOneDayOptionAvailable('2027-01-11', [])).toBe(false)
  })
})
