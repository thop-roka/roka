/**
 * Ιστορικό: ποιο μέλος άλλαξε τι, σε σύνοψη ανά ώρα (μόνο το τελικό αποτέλεσμα), και οι παλιές πρόβες.
 * Η ώρα που τρέχει εμφανίζεται μόλις κλείσει.
 */
import { addHours, addWeeks, format, startOfHour, subDays, subWeeks } from 'date-fns'
import { el } from 'date-fns/locale'
import { useEffect, useState } from 'react'
import { config } from '../../config'
import { useChanges, useMinutesIndex, useRehearsals } from '../../data/hooks'
import { describeChange, summarizeByHour } from '../../domain/history'
import { yesMembers } from '../../domain/rules'
import { DAY_SHORT, dayKeyOf, formatShortDate, toIso } from '../../domain/week'
import { MinutesIcon } from '../../ui/icons'
import { useToday } from '../../ui/today'
import { useOpenMinutes } from '../minutes/openMinutes'
import { useMemberMap } from '../week/model'

/** Ξαναζωγραφίζει τη σελίδα στην αρχή κάθε ώρας, ώστε να εμφανιστεί η ώρα που μόλις έκλεισε. */
function useHourTick() {
  const [, setTick] = useState(0)
  useEffect(() => {
    const now = new Date()
    const timer = setTimeout(
      () => setTick((t) => t + 1),
      addHours(startOfHour(now), 1).getTime() - now.getTime() + 1000,
    )
    return () => clearTimeout(timer)
  })
}

const rehearsalLabel = (date: string) => {
  const d = dayKeyOf(date)
  return `${d ? DAY_SHORT[d] + ' ' : ''}${formatShortDate(date)}`
}

export function HistoryPage() {
  useHourTick()
  const today = useToday()
  const todayIso = toIso(today)
  const changes = useChanges(toIso(subDays(today, config.historyDays)), todayIso)
  // Ένα αίτημα για παλιές και επόμενες πρόβες: οι αλλαγές αφορούν συχνά μελλοντικές.
  const rehearsals = useRehearsals(
    toIso(subWeeks(today, config.pastWeeks)),
    toIso(addWeeks(today, config.monthWeeks + 1)),
  )
  const past = (rehearsals.data ?? []).filter((b) => b.rehearsal.date < todayIso)
  const members = useMemberMap()
  const minutes = useMinutesIndex()
  const openMinutes = useOpenMinutes()
  const pagesOf = (rehearsalId: string) =>
    minutes.data?.find((m) => m.rehearsalId === rehearsalId)?.pages ?? 0
  const nameOf = (id: string | null) => (id && members.get(id)?.name) || 'Κάποιο μέλος'
  const dateOf = (id: string | null) =>
    id ? rehearsals.data?.find((b) => b.rehearsal.id === id)?.rehearsal.date : undefined

  const hours = summarizeByHour(changes.data ?? [], today)
  const nextHour = format(addHours(startOfHour(today), 1), 'HH:mm')

  return (
    <div className="flex flex-col gap-5">
      <section className="flex flex-col gap-3">
        <div>
          <h2 className="m-0 text-lg font-extrabold">Αλλαγές ανά ώρα</h2>
          <p className="m-0 text-[13px] text-muted">
            Τελευταίες {config.historyDays} μέρες. Οι αλλαγές της τρέχουσας ώρας εμφανίζονται στις {nextHour}.
          </p>
        </div>
        {changes.isLoading && <p className="text-muted">Φόρτωση…</p>}
        {changes.data && hours.length === 0 && <p className="text-muted">Καμία αλλαγή.</p>}
        {hours.map((h) => (
          <section key={h.hour.toISOString()} className="flex flex-col gap-1.5">
            <h3 className="m-0 text-sm font-extrabold text-ink-2">
              {format(h.hour, 'EEEE d/M, HH:mm', { locale: el })}–{format(addHours(h.hour, 1), 'HH:mm')}
            </h3>
            <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
              {h.changes.map((c) => {
                const date = dateOf(c.rehearsalId)
                return (
                  <li key={c.id} className="rounded-2xl border border-line bg-white px-3 py-2.5 text-[15px]">
                    <b>{nameOf(c.memberId)}</b>
                    <div className="text-ink-2">
                      {describeChange(c)}
                      {date && <span className="text-muted"> · πρόβα {rehearsalLabel(date)}</span>}
                    </div>
                    {c.comment && <div className="text-sm text-ink-2 italic">«{c.comment}»</div>}
                  </li>
                )
              })}
            </ul>
          </section>
        ))}
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="m-0 text-lg font-extrabold">Παλιές πρόβες</h2>
        {rehearsals.data && past.length === 0 && <p className="text-muted">Δεν υπάρχουν ακόμα.</p>}
        <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
          {[...past].reverse().map((b) => {
            const { rehearsal } = b
            const facilitators = yesMembers(b, 'facilitator').map((id) => nameOf(id))
            const pages = pagesOf(rehearsal.id)
            return (
              <li
                key={rehearsal.id}
                className="flex flex-col gap-0.5 rounded-2xl border border-line bg-white px-3 py-2.5"
              >
                <div className="flex items-center gap-2">
                  <span className="flex-1 font-extrabold">
                    {rehearsalLabel(rehearsal.date)}
                    {rehearsal.cancelled && <span className="font-semibold text-warn"> · ακυρώθηκε</span>}
                  </span>
                  {pages > 0 && (
                    <button
                      type="button"
                      onClick={() => openMinutes(rehearsal.id)}
                      aria-label={`Πρακτικά ${rehearsalLabel(rehearsal.date)}`}
                      className="flex min-h-9 items-center gap-1.5 rounded-full border border-control bg-white px-3 text-[13px] font-bold"
                    >
                      <MinutesIcon size={16} />
                      Πρακτικά · {pages}
                    </button>
                  )}
                </div>
                {!rehearsal.cancelled && (
                  <span className="text-sm text-ink-2">
                    Εμψύχωση: {facilitators.join(', ') || '—'} · Ηθοποιοί: {yesMembers(b, 'actor').length}
                    {b.tags.length > 0 && ` · ${b.tags.map((t) => t.label).join(', ')}`}
                  </span>
                )}
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}
