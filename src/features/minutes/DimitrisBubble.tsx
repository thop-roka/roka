/**
 * Σε κάθε είσοδο στο site, ο Δημήτρης (ζωγραφιά, πάνω αριστερά) ρωτά: «Έχεις διαβάσει τα πρακτικά;»
 * Φαίνεται μόνο αν το μέλος έλειπε από την προηγούμενη πρόβα (δεν είχε πει Ναι) και τα πρακτικά της
 * έχουν ανέβει. Κλείνει μέχρι την επόμενη είσοδο.
 */
import { subDays } from 'date-fns'
import { useState } from 'react'
import { config } from '../../config'
import { useMinutesIndex, useRehearsals } from '../../data/hooks'
import { toIso } from '../../domain/week'
import { CloseIcon } from '../../ui/icons'
import { publicUrl } from '../../ui/photos'
import { useToday } from '../../ui/today'

/** Μέγεθος του κύκλου με τη ζωγραφιά. Το μάγουλο, δίπλα στο στόμα, είναι περίπου στο (64%, 76%). */
const FACE = 104
const MOUTH_Y = Math.round(FACE * 0.76)
const TAIL_H = 18
/** Από την άκρη του συννεφακιού ως το μάγουλο (κενό 4px + 36% του κύκλου). */
const TAIL_W = 4 + Math.round(FACE * 0.36)

/** Η τελευταία πρόβα πριν από σήμερα, αν το μέλος έλειπε και υπάρχουν πρακτικά. */
function useMissedRehearsal(meId: string): string | null {
  const today = useToday()
  const rehearsals = useRehearsals(toIso(subDays(today, 21)), toIso(subDays(today, 1)))
  const minutes = useMinutesIndex()
  const last = (rehearsals.data ?? [])
    .filter((b) => !b.rehearsal.cancelled)
    .sort((a, b) => b.rehearsal.date.localeCompare(a.rehearsal.date))[0]
  if (!last) return null
  const wasThere = last.participations.some((p) => p.memberId === meId && p.status === 'yes')
  const hasMinutes = (minutes.data ?? []).some((m) => m.rehearsalId === last.rehearsal.id)
  return !wasThere && hasMinutes ? last.rehearsal.id : null
}

export function DimitrisBubble({ meId, onOpen }: { meId: string; onOpen: (rehearsalId: string) => void }) {
  const [dismissed, setDismissed] = useState(false)
  const missed = useMissedRehearsal(meId)
  if (dismissed || !missed) return null

  return (
    <div
      role="status"
      aria-label="Πρακτικά"
      className="fixed top-[calc(env(safe-area-inset-top)+10px)] left-2 z-30 flex items-start gap-1"
    >
      <img
        src={publicUrl(config.minutesOwnerPhoto)}
        alt={config.minutesOwner}
        width={FACE}
        height={FACE}
        className="flex-none rounded-full border border-line bg-white shadow-lg"
        style={{ width: FACE, height: FACE }}
      />
      <div className="relative z-10 mt-6 flex max-w-[210px] flex-col gap-2 rounded-2xl border border-line bg-white p-3 shadow-lg">
        <p className="m-0 text-[15px] font-bold">Έχεις διαβάσει τα πρακτικά;</p>
        <p className="m-0 text-[13px] text-ink-2">Έλειπες από την προηγούμενη πρόβα.</p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              setDismissed(true)
              onOpen(missed)
            }}
            className="min-h-10 flex-1 rounded-full bg-leaf px-3 text-sm font-bold text-white"
          >
            Δες τα
          </button>
          <button
            type="button"
            aria-label="Κλείσιμο"
            onClick={() => setDismissed(true)}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-chip"
          >
            <CloseIcon size={16} />
          </button>
        </div>
        {/* Η «ουρά» του συννεφακιού, προς το στόμα του Δημήτρη (αριστερά). */}
        <svg
          aria-hidden="true"
          width={TAIL_W}
          height={TAIL_H}
          viewBox={`0 0 ${TAIL_W} ${TAIL_H}`}
          className="absolute"
          style={{ top: MOUTH_Y - 24 - TAIL_H / 2, left: 1 - TAIL_W }}
        >
          <path
            d={`M${TAIL_W} 1 L0 ${TAIL_H / 2} L${TAIL_W} ${TAIL_H - 1}`}
            fill="white"
            className="stroke-line"
            strokeWidth="1.2"
          />
          <path d={`M${TAIL_W + 1} 2 V${TAIL_H - 2}`} stroke="white" strokeWidth="3" />
        </svg>
      </div>
    </div>
  )
}
