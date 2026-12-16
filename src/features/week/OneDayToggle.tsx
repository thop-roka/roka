/**
 * «Θα έρθω σε μία από τις δύο που δήλωσα» (για μια εβδομάδα).
 * Εμφανίζεται μόνο σε εβδομάδες μέσα στις περιόδους του config.oneDayPeriods (π.χ. εξεταστική).
 */
import { useSetOneDayWeek } from '../../data/hooks'
import type { IsoDate } from '../../domain/types'
import { isOneDayOptionAvailable } from '../../domain/week'
import { errorMessage, useToast } from '../../ui/toast'

export function OneDayToggle({
  weekStart,
  meId,
  checked,
  compact,
}: {
  weekStart: IsoDate
  meId: string
  checked: boolean
  compact?: boolean
}) {
  const setOneDay = useSetOneDayWeek()
  const toast = useToast()
  if (!isOneDayOptionAvailable(weekStart)) return null

  return (
    <label
      className={
        compact
          ? 'flex min-h-10 items-center gap-2 text-sm font-semibold text-ink-2'
          : 'flex min-h-12 items-center gap-3 rounded-2xl border border-line bg-white px-3.5 text-[15px] font-semibold'
      }
    >
      <input
        type="checkbox"
        checked={checked}
        disabled={setOneDay.isPending}
        onChange={(e) =>
          setOneDay.mutate(
            { memberId: meId, weekStart, value: e.target.checked },
            { onError: (err) => toast(errorMessage(err)) },
          )
        }
        className="h-5 w-5 flex-none accent-orange"
      />
      {compact ? 'Μόνο μία μέρα' : 'Θα έρθω σε μία από τις δύο που δήλωσα'}
    </label>
  )
}
