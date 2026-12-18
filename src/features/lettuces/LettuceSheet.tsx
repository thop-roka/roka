/**
 * «Τα μαρούλια του Λευτέρη»: links (φόρμες, ψηφοφορίες κ.λπ.) με προθεσμία.
 * Όσα αφορούν όλα τα άτομα: κάθε μέλος σημειώνει «Το συμπλήρωσα» και ο Λευτέρης ρωτά όσα δεν το έχουν κάνει.
 * Τα υπόλοιπα απλώς υπάρχουν στη λίστα. Αρχειοθετούν μόνο όσα άτομα έχουν το δικαίωμα (member.canArchiveLettuces).
 * Όταν περάσει η προθεσμία, το μαρούλι φεύγει από μόνο του.
 */
import clsx from 'clsx'
import { differenceInCalendarDays, parseISO } from 'date-fns'
import { useState } from 'react'
import { config } from '../../config'
import { useArchiveLettuce, useLettuces, useMembers, useSetLettuceDone } from '../../data/hooks'
import type { Lettuce } from '../../domain/types'
import { genitive } from '../../domain/greek'
import { formatShortDate } from '../../domain/week'
import { Avatar, Sheet } from '../../ui/components'
import { PlusIcon } from '../../ui/icons'
import { publicUrl } from '../../ui/photos'
import { errorMessage, useToast } from '../../ui/toast'
import { useToday } from '../../ui/today'
import { AddLettuceForm } from './AddLettuceForm'

/** Πόσα μαρούλια που αφορούν όλα τα άτομα δεν έχει συμπληρώσει ακόμα το μέλος. */
export function pendingCount(lettuces: Lettuce[] | undefined, meId: string) {
  return (lettuces ?? []).filter((l) => l.forEveryone && !l.doneBy.includes(meId)).length
}

export function LettuceSheet({
  open,
  onOpenChange,
  meId,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  meId: string
}) {
  const lettuces = useLettuces()
  const members = useMembers()
  const [adding, setAdding] = useState(false)
  const activeMembers = (members.data ?? []).filter((m) => m.active).length
  const canArchive = !!members.data?.find((m) => m.id === meId)?.canArchiveLettuces
  const list = [...(lettuces.data ?? [])].sort((a, b) => a.deadline.localeCompare(b.deadline))

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      side="bottom"
      title={`Τα μαρούλια του ${genitive(config.lettuceOwner)}`}
      header={<Avatar src={publicUrl(config.lettuceOwnerPhoto)} name={config.lettuceOwner} size={52} />}
    >
      {lettuces.isLoading && <p className="text-muted">Φόρτωση…</p>}
      {lettuces.data && list.length === 0 && !adding && (
        <p className="text-muted">Δεν υπάρχει κανένα μαρούλι αυτή τη στιγμή.</p>
      )}
      <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
        {list.map((l) => (
          <LettuceRow key={l.id} lettuce={l} meId={meId} total={activeMembers} canArchive={canArchive} />
        ))}
      </ul>
      {adding ? (
        <AddLettuceForm meId={meId} onDone={() => setAdding(false)} />
      ) : (
        <button
          type="button"
          onClick={() => setAdding(true)}
          className="flex min-h-14 items-center justify-center gap-2 rounded-2xl border-[1.5px] border-dashed border-leaf bg-leaf-wash font-bold text-leaf-ink"
        >
          <PlusIcon /> Νέο μαρούλι
        </button>
      )}
    </Sheet>
  )
}

function LettuceRow({
  lettuce,
  meId,
  total,
  canArchive,
}: {
  lettuce: Lettuce
  meId: string
  total: number
  canArchive: boolean
}) {
  const today = useToday()
  const setDone = useSetLettuceDone()
  const archive = useArchiveLettuce()
  const toast = useToast()
  const done = lettuce.forEveryone && lettuce.doneBy.includes(meId)
  const daysLeft = differenceInCalendarDays(parseISO(lettuce.deadline), today)
  const urgent = !done && daysLeft <= 2

  return (
    <li
      className={clsx(
        'flex flex-col gap-2 rounded-2xl border p-3',
        done ? 'border-leaf-line bg-leaf-wash' : 'border-line bg-white',
      )}
    >
      <a
        href={lettuce.url}
        target="_blank"
        rel="noopener noreferrer"
        className="text-[16px] font-extrabold text-ink"
      >
        {lettuce.name} ↗
      </a>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-ink-2">
        <span className={clsx(urgent && 'font-bold text-warn')}>
          έως {formatShortDate(lettuce.deadline)}
          {daysLeft === 0 ? ' (σήμερα)' : daysLeft === 1 ? ' (αύριο)' : ''}
        </span>
        {lettuce.forEveryone && (
          <span>
            {lettuce.doneBy.length}/{total} το συμπλήρωσαν
          </span>
        )}
      </div>
      {(lettuce.forEveryone || canArchive) && (
        <div className="flex items-center gap-2">
          {lettuce.forEveryone ? (
            <label className="flex min-h-11 flex-1 items-center gap-2.5 text-[15px] font-semibold">
              <input
                type="checkbox"
                checked={done}
                disabled={setDone.isPending}
                onChange={(e) =>
                  setDone.mutate(
                    { lettuceId: lettuce.id, memberId: meId, done: e.target.checked },
                    { onError: (err) => toast(errorMessage(err)) },
                  )
                }
                className="h-5.5 w-5.5 accent-leaf"
              />
              Το συμπλήρωσα
            </label>
          ) : (
            <span className="flex-1" />
          )}
          {canArchive && (
            <button
              type="button"
              disabled={archive.isPending}
              onClick={() => {
                if (window.confirm(`Να φύγει το «${lettuce.name}» από τη λίστα;`)) archive.mutate(lettuce.id)
              }}
              className="min-h-10 px-2 text-[13px] font-semibold text-muted underline"
            >
              Αρχειοθέτηση
            </button>
          )}
        </div>
      )}
    </li>
  )
}
