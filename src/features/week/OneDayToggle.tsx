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
          ? 'flex min-h-8 items-center gap-1.5 text-[13px] font-semibold text-ink-2'
          : // Σε μία σειρά: τα γράμματα μικραίνουν λίγο στα στενά κινητά αντί να σπάσει η πρόταση.
            'flex min-h-12 items-center gap-2.5 rounded-2xl border border-line bg-white px-3 text-[min(15px,3.6vw)] font-semibold whitespace-nowrap'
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
        className={compact ? 'h-4 w-4 flex-none accent-orange' : 'h-5 w-5 flex-none accent-orange'}
      />
      {compact ? 'Μόνο μία μέρα' : 'Θα έρθω σε μία από τις δύο που δήλωσα'}
    </label>
  )
}
