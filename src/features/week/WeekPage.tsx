/** Η κύρια οθόνη: μία εβδομάδα, επιλογή Τρίτης/Πέμπτης και η κάρτα της πρόβας. */
import clsx from 'clsx'
import { useSearchParams } from 'react-router'
import { actorsSummary } from '../../domain/rules'
import type { DayKey } from '../../domain/types'
import {
  DAY_LABEL,
  formatShortDate,
  formatWeekLabel,
  rehearsalDates,
  shiftWeek,
  toIso,
} from '../../domain/week'
import { RoundIconButton, toneDot } from '../../ui/components'
import { ChevronLeftIcon, ChevronRightIcon } from '../../ui/icons'
import { useToday } from '../../ui/today'
import { defaultSelection, orangeChecker, useMemberMap, useWeeks } from './model'
import { OneDayToggle } from './OneDayToggle'
import { actorsBadge, RehearsalCard } from './RehearsalCard'

const DAYS: DayKey[] = ['tue', 'thu']

export function WeekPage({ meId }: { meId: string }) {
  const today = useToday()
  const todayIso = toIso(today)
  const [params, setParams] = useSearchParams()
  const fallback = defaultSelection(today)
  // Μόνο τρέχουσες και επόμενες πρόβες: οι παλιές είναι στο Ιστορικό.
  const requested = params.get('w')
  const weekStart = requested && requested > fallback.weekStart ? requested : fallback.weekStart
  const dates = rehearsalDates(weekStart)
  const days = DAYS.filter((d) => dates[d] >= todayIso)
  const wanted = params.get('d')
  const day: DayKey =
    days.find((d) => d === wanted) ?? (weekStart === fallback.weekStart ? fallback.day : days[0])

  const { weeks, isLoading, error } = useWeeks([weekStart])
  const week = weeks[0]
  const members = useMemberMap()
  const bundle = week.bundles[day]

  const go = (w: string, d: DayKey) => setParams({ w, d }, { replace: true })
  const isOrange = orangeChecker(week)
  const orangeCount = new Set(
    DAYS.flatMap((d) => week.bundles[d]?.participations ?? [])
      .filter((p) => p.status === 'yes' && isOrange(p.memberId))
      .map((p) => p.memberId),
  ).size

  return (
    <div className="flex flex-col gap-3">
      <nav aria-label="Εβδομάδα" className="mx-auto flex w-full max-w-[280px] items-center gap-2">
        <RoundIconButton
          aria-label="Προηγούμενη εβδομάδα"
          disabled={weekStart <= fallback.weekStart}
          onClick={() => go(shiftWeek(weekStart, -1), day)}
          small
        >
          <ChevronLeftIcon />
        </RoundIconButton>
        <div className="flex flex-1 flex-col items-center">
          <span className="text-sm font-extrabold">{formatWeekLabel(weekStart)}</span>
          {weekStart !== fallback.weekStart && (
            <button
              type="button"
              onClick={() => go(fallback.weekStart, fallback.day)}
              className="text-xs font-bold text-leaf-ink underline"
            >
              Πίσω στην επόμενη πρόβα
            </button>
          )}
        </div>
        <RoundIconButton aria-label="Επόμενη εβδομάδα" onClick={() => go(shiftWeek(weekStart, 1), day)} small>
          <ChevronRightIcon />
        </RoundIconButton>
      </nav>

      <OneDayToggle weekStart={weekStart} meId={meId} checked={week.oneDay.has(meId)} />
      {orangeCount > 0 && (
        <p className="m-0 text-[13px] font-semibold text-orange-ink">
          {orangeCount === 1 ? '1 άτομο είπε' : `${orangeCount} άτομα είπαν`} Ναι και στις δύο, αλλά θα έρθει
          μόνο στη μία.
        </p>
      )}

      <div
        role="tablist"
        aria-label="Ημέρα πρόβας"
        className={clsx('grid gap-2', days.length > 1 && 'grid-cols-2')}
      >
        {days.map((d) => {
          const b = week.bundles[d]
          const tone =
            b && !b.rehearsal.cancelled
              ? actorsBadge(actorsSummary(b, week.bundles, week.oneDay)).tone
              : 'neutral'
          const selected = d === day
          return (
            <button
              key={d}
              role="tab"
              aria-selected={selected}
              onClick={() => go(weekStart, d)}
              className={clsx(
                'flex min-h-14 items-center justify-center gap-2 rounded-2xl border-[1.5px] text-[15px] font-bold',
                selected ? 'border-ink bg-ink text-white' : 'border-line bg-white text-ink',
              )}
            >
              <span className={clsx('h-2.5 w-2.5 rounded-full', toneDot[tone])} aria-hidden="true" />
              {DAY_LABEL[d]} {formatShortDate(dates[d])}
            </button>
          )
        })}
      </div>

      {error ? (
        <p role="alert" className="text-warn">
          Δεν φόρτωσαν οι πρόβες. Έλεγξε τη σύνδεση και δοκίμασε ξανά.
        </p>
      ) : isLoading ? (
        <p className="text-muted">Φόρτωση…</p>
      ) : bundle ? (
        <RehearsalCard bundle={bundle} week={week} meId={meId} members={members} />
      ) : (
        <p className="rounded-3xl border border-dashed border-control p-6 text-center text-muted">
          Δεν υπάρχει πρόβα αυτή τη μέρα.
        </p>
      )}
    </div>
  )
}
