import { describeChange, summarizeByHour } from './history'
import type { ChangeLogEntry } from './types'

const entry = (e: Partial<ChangeLogEntry>): ChangeLogEntry => ({
  id: '1',
  at: '2027-01-12T10:00:00Z',
  memberId: 'm1',
  rehearsalId: 'r1',
  entity: 'participation',
  oldValue: null,
  newValue: null,
  comment: null,
  ...e,
})

describe('describeChange', () => {
  it('γράφει την πρώτη δήλωση', () => {
    expect(describeChange(entry({ newValue: 'actor:yes' }))).toBe('Συμμετοχή: Ναι ως ηθοποιός')
  })

  it('γράφει αλλαγή από Ναι σε Όχι', () => {
    expect(describeChange(entry({ oldValue: 'facilitator:yes', newValue: 'actor:no' }))).toBe(
      'Συμμετοχή: Ναι στην εμψύχωση → Όχι',
    )
  })

  it('θεωρεί διαγραφή (χωρίς νέα τιμή) ως Όχι', () => {
    expect(describeChange(entry({ entity: 'cleaning', oldValue: 'yes' }))).toBe('Καθαριότητα: Ναι → Όχι')
  })

  it('ξεχωρίζει την αλλαγή μόνο σχολίου', () => {
    expect(describeChange(entry({ oldValue: 'actor:yes', newValue: 'actor:yes', comment: 'αργώ' }))).toBe(
      'Συμμετοχή: άλλαξε σχόλιο',
    )
  })

  it('γράφει το «μόνο μία μέρα»', () => {
    expect(describeChange(entry({ entity: 'one_day_week', newValue: '2027-01-11' }))).toBe(
      'δήλωσε «μόνο μία μέρα» για την εβδομάδα 11/1',
    )
  })
})

describe('summarizeByHour', () => {
  const now = new Date('2027-01-12T18:20:00Z')
  const at = (time: string) => `2027-01-12T${time}:00Z`

  it('κρατά μόνο την τελική αλλαγή κάθε ατόμου μέσα στην ώρα', () => {
    const hours = summarizeByHour(
      [
        entry({ id: '1', at: at('17:05'), oldValue: 'actor:yes', newValue: 'actor:no' }),
        entry({ id: '2', at: at('17:10'), oldValue: 'actor:no', newValue: 'facilitator:yes' }),
      ],
      now,
    )
    expect(hours).toHaveLength(1)
    expect(hours[0].changes.map(describeChange)).toEqual(['Συμμετοχή: Ναι ως ηθοποιός → Ναι στην εμψύχωση'])
  })

  it('κρύβει όποιον γύρισε εκεί που ήταν', () => {
    const hours = summarizeByHour(
      [
        entry({ id: '1', at: at('17:05'), entity: 'cleaning', oldValue: 'yes', newValue: 'no' }),
        entry({ id: '2', at: at('17:20'), entity: 'cleaning', oldValue: 'no', newValue: 'yes' }),
        entry({ id: '5', at: at('17:01'), rehearsalId: 'r2', newValue: 'actor:yes' }),
        entry({ id: '6', at: at('17:02'), rehearsalId: 'r2', oldValue: 'actor:yes', newValue: 'actor:no' }),
        entry({
          id: '3',
          at: at('17:30'),
          entity: 'one_day_week',
          rehearsalId: null,
          newValue: '2027-01-11',
        }),
        entry({
          id: '4',
          at: at('17:40'),
          entity: 'one_day_week',
          rehearsalId: null,
          oldValue: '2027-01-11',
        }),
      ],
      now,
    )
    expect(hours).toEqual([])
  })

  it('ξεχωρίζει τις ώρες, νεότερη πρώτη, και κρατά τα σχόλια', () => {
    const hours = summarizeByHour(
      [
        entry({ id: '1', at: at('16:05'), newValue: 'actor:yes' }),
        entry({ id: '2', at: at('17:05'), oldValue: 'actor:yes', newValue: 'actor:yes', comment: 'αργώ' }),
      ],
      now,
    )
    expect(hours.map((h) => h.hour.toISOString())).toEqual([
      '2027-01-12T17:00:00.000Z',
      '2027-01-12T16:00:00.000Z',
    ])
    expect(hours[0].changes[0].comment).toBe('αργώ')
  })

  it('δεν δείχνει την ώρα που δεν έχει κλείσει ακόμα', () => {
    expect(summarizeByHour([entry({ at: at('18:05'), newValue: 'actor:yes' })], now)).toEqual([])
  })
})
