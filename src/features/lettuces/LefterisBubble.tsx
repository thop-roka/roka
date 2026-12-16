/**
 * Σε κάθε είσοδο στο site, ο Λευτέρης ρωτά: «Συμπλήρωσες τα μαρούλια;»
 * Φαίνεται όταν το μέλος έχει μαρούλια που δεν έχει συμπληρώσει. Κλείνει μέχρι την επόμενη είσοδο.
 */
import { useState } from 'react'
import { config } from '../../config'
import { useLettuces } from '../../data/hooks'
import { Avatar } from '../../ui/components'
import { CloseIcon } from '../../ui/icons'
import { publicUrl } from '../../ui/photos'
import { pendingCount } from './LettuceSheet'

export function LefterisBubble({ meId, onOpen }: { meId: string; onOpen: () => void }) {
  const [dismissed, setDismissed] = useState(false)
  const lettuces = useLettuces()
  const pending = pendingCount(lettuces.data, meId)
  if (dismissed || pending === 0) return null

  return (
    <div
      role="status"
      className="fixed top-[calc(env(safe-area-inset-top)+68px)] right-3 z-30 flex max-w-[300px] items-start gap-2"
    >
      <div className="relative flex flex-1 flex-col gap-2 rounded-2xl rounded-tr-sm border border-line bg-white p-3 shadow-lg">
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
      </div>
      <Avatar src={publicUrl(config.lettuceOwnerPhoto)} name={config.lettuceOwner} size={44} />
    </div>
  )
}
