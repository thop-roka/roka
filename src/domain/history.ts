/** Μετατρέπει μια εγγραφή του ιστορικού σε πρόταση που διαβάζεται («Ναι ως ηθοποιός → Όχι»). */
import type { ChangeLogEntry } from './types'
import { formatShortDate } from './week'

const participationText: Record<string, string> = {
  'actor:yes': 'Ναι ως ηθοποιός',
  'facilitator:yes': 'Ναι στην εμψύχωση',
  'actor:no': 'Όχι',
  'facilitator:no': 'Όχι',
}

const cleaningText: Record<string, string> = { yes: 'Ναι', maybe: 'Ίσως', no: 'Όχι' }

/** Η πρόταση για μία αλλαγή, χωρίς το όνομα και την ώρα (αυτά τα βάζει η οθόνη). */
export function describeChange(entry: ChangeLogEntry): string {
  const { entity, oldValue, newValue } = entry
  if (entity === 'one_day_week') {
    return newValue
      ? `δήλωσε «μόνο μία μέρα» για την εβδομάδα ${formatShortDate(newValue)}`
      : `έβγαλε το «μόνο μία μέρα» για την εβδομάδα ${formatShortDate(oldValue ?? '')}`
  }
  if (entity === 'tag') return `πρόσθεσε το σημαιάκι «${newValue}»`

  const text = entity === 'cleaning' ? cleaningText : participationText
  const what = entity === 'cleaning' ? 'Καθαριότητα' : 'Συμμετοχή'
  const from = oldValue ? text[oldValue] : null
  const to = newValue ? text[newValue] : 'Όχι'
  if (from === to) return `${what}: άλλαξε σχόλιο`
  return from ? `${what}: ${from} → ${to}` : `${what}: ${to}`
}

export interface HourSummary {
  /** Αρχή της ώρας (π.χ. 17:00). */
  hour: Date
  /** Μία εγγραφή ανά μέλος/πρόβα/θέμα: η συνολική αλλαγή μέσα στην ώρα. */
  changes: ChangeLogEntry[]
}

/** «Καμία δήλωση» και «Όχι» είναι το ίδιο πράγμα για το ιστορικό. */
const normalize = (value: string | null) => (!value || value === 'no' || value.endsWith(':no') ? 'no' : value)

const hourOf = (at: string) => {
  const d = new Date(at)
  d.setMinutes(0, 0, 0)
  return d
}

/**
 * Το ιστορικό ανά ώρα, μόνο για ώρες που έχουν κλείσει (πριν από `now`).
 * Μέσα σε κάθε ώρα κρατά μόνο το τελικό αποτέλεσμα κάθε ατόμου:
 * Ναι → Όχι → Ναι δεν φαίνεται καθόλου, Ναι → Όχι → Ίσως φαίνεται ως Ναι → Ίσως.
 */
export function summarizeByHour(entries: ChangeLogEntry[], now: Date): HourSummary[] {
  const currentHour = hourOf(now.toISOString()).getTime()
  const groups = new Map<string, ChangeLogEntry[]>()
  for (const e of [...entries].sort((a, b) => a.at.localeCompare(b.at) || a.id.localeCompare(b.id))) {
    const hour = hourOf(e.at).getTime()
    if (hour >= currentHour) continue
    // Το «μόνο μία μέρα» και τα σημαιάκια ξεχωρίζουν ανά εβδομάδα / ανά σημαιάκι.
    const subject = e.entity === 'participation' || e.entity === 'cleaning' ? '' : (e.newValue ?? e.oldValue)
    const key = [hour, e.memberId, e.rehearsalId, e.entity, subject].join('|')
    groups.set(key, [...(groups.get(key) ?? []), e])
  }

  const byHour = new Map<number, ChangeLogEntry[]>()
  for (const [key, list] of groups) {
    const first = list[0]
    const last = list[list.length - 1]
    const net: ChangeLogEntry = { ...last, oldValue: first.oldValue }
    const valueChanged = normalize(first.oldValue) !== normalize(last.newValue)
    const commentChanged = list.some((e) => e.oldValue === e.newValue)
    if (!valueChanged && !commentChanged) continue
    const hour = Number(key.split('|')[0])
    byHour.set(hour, [...(byHour.get(hour) ?? []), net])
  }

  return [...byHour.entries()]
    .sort(([a], [b]) => b - a)
    .map(([hour, changes]) => ({
      hour: new Date(hour),
      changes: changes.sort((a, b) => b.at.localeCompare(a.at)),
    }))
}
