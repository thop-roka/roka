/**
 * Οι επόμενες 4 εβδομάδες σε μία οθόνη, για γρήγορη (και μαζική) δήλωση.
 * Η μαζική δήλωση βάζει «Ναι ως ηθοποιό» μόνο όπου δεν υπάρχει ήδη «Ναι».
 */
import clsx from 'clsx'
import { useNavigate } from 'react-router'
import { useBulkParticipation, useSetCleaning, useSetParticipation } from '../../data/hooks'
import {
  actorsSummary,
  bulkTargets,
  canJoinFacilitation,
  cleaningOf,
  cleaningSummary,
  roleOf,
} from '../../domain/rules'
import type { DayKey, RehearsalBundle, Role } from '../../domain/types'
import { DAY_SHORT, formatShortDate, formatWeekLabel, toIso, upcomingWeeks } from '../../domain/week'
import type { Tone } from '../../ui/components'
import { BroomIcon } from '../../ui/icons'
import { errorMessage, useToast } from '../../ui/toast'
import { useToday } from '../../ui/today'
import { defaultSelection, useWeeks, type WeekModel } from '../week/model'
import { OneDayToggle } from '../week/OneDayToggle'
import { actorsBadge } from '../week/RehearsalCard'

const DAYS: DayKey[] = ['tue', 'thu']

/** Το χρώμα κειμένου για κάθε τόνο του label (εδώ ως απλό κείμενο, για να χωρά σε μία γραμμή). */
const toneText: Record<Tone, string> = {
  ok: 'text-leaf-ink',
  maybe: 'text-orange-ink',
  warn: 'text-warn',
  neutral: 'text-muted',
}

export function MonthPage({ meId }: { meId: string }) {
  const today = useToday()
  const todayIso = toIso(today)
  // Από την εβδομάδα της επόμενης πρόβας (Παρ–Κυρ: από την επόμενη εβδομάδα).
  const firstWeek = defaultSelection(today).weekStart
  const { weeks, isLoading, error } = useWeeks(upcomingWeeks(firstWeek))
  const bulk = useBulkParticipation()
  const toast = useToast()

  // Μόνο πρόβες από σήμερα και μετά.
  const upcoming = (d?: DayKey) =>
    weeks
      .flatMap((w) => DAYS.filter((k) => !d || k === d).map((k) => w.bundles[k]))
      .filter((b): b is RehearsalBundle => !!b && b.rehearsal.date >= todayIso)

  function declare(d?: DayKey) {
    const ids = bulkTargets(upcoming(d), meId)
    if (!ids.length) {
      toast('Έχεις ήδη δηλώσει σε όλες.')
      return
    }
    bulk.mutate(
      { memberId: meId, rehearsalIds: ids },
      {
        onSuccess: (n) => toast(n === 1 ? 'Δηλώθηκε 1 πρόβα.' : `Δηλώθηκαν ${n} πρόβες.`),
        onError: (e) => toast(errorMessage(e)),
      },
    )
  }

  if (error)
    return (
      <p role="alert" className="text-warn">
        Δεν φόρτωσαν οι πρόβες. Δοκίμασε ξανά.
      </p>
    )
  if (isLoading) return <p className="text-muted">Φόρτωση…</p>

  return (
    <div className="flex flex-col gap-2">
      <section
        aria-label="Μαζική δήλωση"
        className="flex flex-col gap-1.5 rounded-2xl border border-line bg-white px-3 py-2.5"
      >
        <div className="flex items-center gap-1.5">
          <h2 className="m-0 flex-1 text-sm font-extrabold whitespace-nowrap">Ναι ως ηθοποιό σε…</h2>
          {(
            [
              [undefined, 'Όλες'],
              ['tue', 'Τρίτες'],
              ['thu', 'Πέμπτες'],
            ] as const
          ).map(([d, text]) => (
            <button
              key={text}
              type="button"
              disabled={bulk.isPending}
              onClick={() => declare(d)}
              className="min-h-8 rounded-lg border border-control bg-white px-2 text-[13px] font-bold disabled:opacity-40"
            >
              {text}
            </button>
          ))}
        </div>
        <p className="m-0 text-xs text-muted">Δεν αλλάζει όσες έχεις ήδη δηλώσει (π.χ. εμψύχωση).</p>
      </section>

      {weeks.map((w) => (
        <WeekCard key={w.weekStart} week={w} meId={meId} todayIso={todayIso} />
      ))}
    </div>
  )
}

function WeekCard({ week, meId, todayIso }: { week: WeekModel; meId: string; todayIso: string }) {
  return (
    <section
      aria-label={`Εβδομάδα ${formatWeekLabel(week.weekStart)}`}
      className="rounded-2xl border border-line bg-white px-2.5 py-2"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-3 px-0.5">
        <h2 className="m-0 text-sm font-extrabold">{formatWeekLabel(week.weekStart)}</h2>
        <OneDayToggle weekStart={week.weekStart} meId={meId} checked={week.oneDay.has(meId)} compact />
      </div>
      <ul className="m-0 mt-1.5 flex list-none flex-col gap-1 p-0">
        {DAYS.map((d) => {
          const b = week.bundles[d]
          // Μόνο πρόβες από σήμερα και μετά.
          return b && b.rehearsal.date >= todayIso ? (
            <DayRow key={d} day={d} bundle={b} week={week} meId={meId} />
          ) : null
        })}
      </ul>
    </section>
  )
}

function DayRow({
  day,
  bundle,
  week,
  meId,
}: {
  day: DayKey
  bundle: RehearsalBundle
  week: WeekModel
  meId: string
}) {
  const navigate = useNavigate()
  const setParticipation = useSetParticipation()
  const setCleaning = useSetCleaning()
  const toast = useToast()
  const { rehearsal } = bundle
  const role = roleOf(bundle, meId)
  const cleaning = cleaningOf(bundle, meId)
  const actors = actorsSummary(bundle, week.bundles, week.oneDay)
  const badge = actorsBadge(actors)
  const clean = cleaningSummary(bundle)
  const busy = setParticipation.isPending || setCleaning.isPending
  const onError = (e: unknown) => toast(errorMessage(e))

  const toggleRole = (r: Role) =>
    setParticipation.mutate(
      { rehearsalId: rehearsal.id, memberId: meId, role: role === r ? null : r },
      { onError },
    )

  const open = () => navigate(`/?w=${week.weekStart}&d=${day}`)

  return (
    <li className="flex items-center gap-2 rounded-xl bg-ground py-1.5 pr-1.5 pl-2.5">
      <button
        type="button"
        onClick={open}
        className="flex min-h-9 min-w-0 flex-1 flex-col items-start text-left"
      >
        <span className="text-sm leading-tight font-extrabold">
          {DAY_SHORT[day]} {formatShortDate(rehearsal.date)}
        </span>
        <span className="flex flex-wrap items-center gap-x-1.5 text-[11px] leading-tight font-bold">
          {rehearsal.cancelled ? (
            <span className={toneText.warn}>Ακυρώθηκε</span>
          ) : (
            <span className={toneText[badge.tone]}>{badge.text}</span>
          )}
          {!rehearsal.cancelled && !clean.covered && <span className="text-warn">καθ. −{clean.missing}</span>}
        </span>
      </button>
      {!rehearsal.cancelled && (
        <div className="flex flex-none gap-1">
          <Toggle on={role === 'actor'} disabled={busy} onClick={() => toggleRole('actor')}>
            Ηθοποιό
          </Toggle>
          <Toggle
            on={role === 'facilitator'}
            disabled={busy || !canJoinFacilitation(bundle, meId)}
            onClick={() => toggleRole('facilitator')}
          >
            Εμψ.
          </Toggle>
          <Toggle
            on={cleaning === 'yes'}
            disabled={busy}
            label="Καθαριότητα"
            onClick={() =>
              setCleaning.mutate(
                { rehearsalId: rehearsal.id, memberId: meId, status: cleaning === 'yes' ? 'no' : 'yes' },
                { onError },
              )
            }
          >
            <BroomIcon />
          </Toggle>
        </div>
      )}
    </li>
  )
}

function Toggle({
  on,
  disabled,
  label,
  onClick,
  children,
}: {
  on: boolean
  disabled?: boolean
  label?: string
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={clsx(
        'flex min-h-9 items-center justify-center rounded-lg border-[1.5px] px-2 text-[13px] font-bold disabled:opacity-40',
        on ? 'border-leaf bg-leaf text-white' : 'border-control bg-white text-ink',
      )}
    >
      {children}
    </button>
  )
}
