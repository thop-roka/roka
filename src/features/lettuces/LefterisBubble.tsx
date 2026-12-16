/**
 * Σε κάθε είσοδο στο site, ο Λευτέρης (ζωγραφιά) ρωτά: «Συμπλήρωσες τα μαρούλια;»
 * Το συννεφάκι βγαίνει από το στόμα του. Φαίνεται όταν το μέλος έχει μαρούλια που δεν έχει
 * συμπληρώσει. Κλείνει μέχρι την επόμενη είσοδο.
 */
import { useState } from 'react'
import { config } from '../../config'
import { useLettuces } from '../../data/hooks'
import { CloseIcon } from '../../ui/icons'
import { publicUrl } from '../../ui/photos'
import { pendingCount } from './LettuceSheet'

/** Μέγεθος του κύκλου με τη ζωγραφιά. Το στόμα είναι περίπου στο (20%, 69%) της εικόνας. */
const FACE = 116
const MOUTH_Y = Math.round(FACE * 0.69)
const TAIL_H = 18
/** Από την άκρη του συννεφακιού ως το στόμα (κενό 4px + 20% του κύκλου). */
const TAIL_W = 4 + Math.round(FACE * 0.2)

export function LefterisBubble({ meId, onOpen }: { meId: string; onOpen: () => void }) {
  const [dismissed, setDismissed] = useState(false)
  const lettuces = useLettuces()
  const pending = pendingCount(lettuces.data, meId)
  if (dismissed || pending === 0) return null

  return (
    <div
      role="status"
      className="fixed right-2 bottom-[calc(env(safe-area-inset-bottom)+14px)] z-30 flex items-start gap-1"
    >
      <div className="relative z-10 flex max-w-[210px] flex-col gap-2 rounded-2xl border border-line bg-white p-3 shadow-lg">
        <p className="m-0 text-[15px] font-bold">Συμπλήρωσες τα μαρούλια;</p>
        <p className="m-0 text-[13px] text-ink-2">
          {pending === 1 ? 'Σου λείπει 1.' : `Σου λείπουν ${pending}.`}
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              setDismissed(true)
              onOpen()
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
        {/* Η «ουρά» του συννεφακιού, ως το στόμα του Λευτέρη. */}
        <svg
          aria-hidden="true"
          width={TAIL_W}
          height={TAIL_H}
          viewBox={`0 0 ${TAIL_W} ${TAIL_H}`}
          className="absolute"
          style={{ top: MOUTH_Y - TAIL_H / 2, right: 1 - TAIL_W }}
        >
          <path
            d={`M0 1 L${TAIL_W} ${TAIL_H / 2} L0 ${TAIL_H - 1}`}
            fill="white"
            className="stroke-line"
            strokeWidth="1.2"
          />
          <path d={`M-1 2 V${TAIL_H - 2}`} stroke="white" strokeWidth="3" />
        </svg>
      </div>
      <img
        src={publicUrl(config.lettuceOwnerPhoto)}
        alt={config.lettuceOwner}
        width={FACE}
        height={FACE}
        className="flex-none rounded-full border border-line bg-white shadow-lg"
        style={{ width: FACE, height: FACE }}
      />
    </div>
  )
}
