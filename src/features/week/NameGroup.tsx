/**
 * Μια ομάδα ονομάτων (εμψύχωση, ηθοποιά, καθαριότητα) με σχόλια.
 * - Πατάς το δικό σου όνομα → γράφεις/αλλάζεις σχόλιο.
 * - Πατάς άλλο όνομα → βλέπεις το σχόλιό του (αν έχει, φαίνεται το (i)) και κουμπιά κλήσης/μηνύματος.
 */
import clsx from 'clsx'
import { useState } from 'react'
import { useSetComment } from '../../data/hooks'
import type { Member } from '../../domain/types'
import { GhostButton, NamePill, PrimaryButton, type PillVariant } from '../../ui/components'
import { CloseIcon, PhoneIcon } from '../../ui/icons'
import { errorMessage, useToast } from '../../ui/toast'

export interface NameEntry {
  memberId: string
  comment: string | null
  /** Σχόλιο του ίδιου ατόμου από άλλη ενότητα (π.χ. από τα ηθοποιά), μόνο για ανάγνωση. */
  otherComment?: { label: string; text: string }
  /** Είπε «Ίσως» (καθαριότητα). */
  maybe?: boolean
}

export function NameGroup({
  kind,
  rehearsalId,
  rows,
  meId,
  members,
  variantOf,
  after,
  compact = true,
}: {
  kind: 'participation' | 'cleaning'
  rehearsalId: string
  rows: { label?: string; entries: NameEntry[] }[]
  meId: string
  members: Map<string, Member>
  variantOf: (memberId: string) => PillVariant
  /** Κάτι που μπαίνει μετά τα ονόματα της πρώτης σειράς (π.χ. «Κανένα άτομο ακόμα»). */
  after?: React.ReactNode
  /** Μικρά ονόματα, σαν λίστα (το προεπιλεγμένο). */
  compact?: boolean
}) {
  const [openId, setOpenId] = useState<string | null>(null)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')
  const setComment = useSetComment()
  const toast = useToast()

  const all = rows.flatMap((r) => r.entries)
  const mine = all.find((e) => e.memberId === meId)
  const open = all.find((e) => e.memberId === openId)
  const openMember = open ? members.get(open.memberId) : undefined
  const nameOf = (id: string) => members.get(id)?.name ?? '…'

  function clickName(entry: NameEntry) {
    if (entry.memberId === meId) {
      setDraft(entry.comment ?? '')
      setEditing(true)
      setOpenId(null)
    } else {
      setOpenId(openId === entry.memberId ? null : entry.memberId)
      setEditing(false)
    }
  }

  function save(comment: string | null) {
    setComment.mutate(
      { kind, rehearsalId, memberId: meId, comment },
      { onError: (e) => toast(errorMessage(e)), onSuccess: () => setEditing(false) },
    )
  }

  return (
    <div className="flex flex-col gap-2.5">
      {rows.map((row, i) => (
        <div
          key={row.label ?? i}
          className={clsx('flex flex-wrap items-center', compact ? 'gap-1' : 'gap-1.5')}
        >
          {row.label && row.entries.length > 0 && (
            <span className="text-[13px] font-bold text-ink-2">{row.label}</span>
          )}
          {row.entries.map((e) => {
            const isMe = e.memberId === meId
            const name = nameOf(e.memberId)
            const anyComment = !!e.comment || !!e.otherComment
            return (
              <NamePill
                key={e.memberId}
                name={isMe ? `${name} (εσύ)` : name}
                variant={variantOf(e.memberId)}
                hasComment={isMe ? !!e.comment : anyComment}
                canAddComment={isMe && !e.comment}
                onClick={() => clickName(e)}
                compact={compact}
                maybe={e.maybe}
                label={
                  isMe
                    ? e.comment
                      ? 'Άλλαξε το σχόλιό σου'
                      : 'Γράψε σχόλιο'
                    : anyComment
                      ? `Σχόλιο από ${name}${e.maybe ? ' (ίσως)' : ''}`
                      : `${name}${e.maybe ? ' (ίσως)' : ''}: κλήση ή μήνυμα`
                }
              />
            )
          })}
          {i === 0 && after}
        </div>
      ))}

      {/* Τα σχόλια φαίνονται πάντα ως κείμενο, χωρίς να χρειάζεται να πατήσεις το όνομα. */}
      {all.some((e) => e.comment || e.otherComment) && (
        <ul className="m-0 flex list-none flex-col gap-1 p-0 text-[13px] leading-snug text-ink-2">
          {all.flatMap((e) => [
            ...(e.comment
              ? [
                  <li key={`${e.memberId}-own`}>
                    <b className="text-ink">{nameOf(e.memberId)}:</b> {e.comment}
                  </li>,
                ]
              : []),
            ...(e.otherComment
              ? [
                  <li key={`${e.memberId}-other`}>
                    <b className="text-ink">{nameOf(e.memberId)}</b> ({e.otherComment.label.toLowerCase()}):{' '}
                    {e.otherComment.text}
                  </li>,
                ]
              : []),
          ])}
        </ul>
      )}

      {open && openMember && (
        <div className="flex items-start gap-1.5 rounded-2xl border border-control bg-white py-2.5 pr-1.5 pl-3 text-sm leading-snug">
          <div className="flex flex-1 flex-col gap-2">
            <b>{openMember.name}</b>
            {openMember.phone && <ContactLinks phone={openMember.phone} />}
          </div>
          <button
            type="button"
            aria-label="Κλείσιμο"
            onClick={() => setOpenId(null)}
            className="flex h-8 w-8 flex-none items-center justify-center text-muted"
          >
            <CloseIcon size={16} />
          </button>
        </div>
      )}

      {editing && (
        <div className="flex flex-col gap-2 rounded-2xl border-[1.5px] border-leaf bg-white p-3">
          <label htmlFor={`note-${kind}-${rehearsalId}`} className="text-[13px] font-semibold text-ink-2">
            Το σχόλιό σου
          </label>
          <textarea
            id={`note-${kind}-${rehearsalId}`}
            rows={2}
            maxLength={500}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="π.χ. θα αργήσω 15′"
            className="resize-none rounded-xl border border-control px-2.5 py-2 text-[15px]"
          />
          <div className="flex flex-wrap gap-2">
            <PrimaryButton
              onClick={() => save(draft)}
              disabled={setComment.isPending}
              className="min-h-10 text-sm"
            >
              Αποθήκευση
            </PrimaryButton>
            <GhostButton onClick={() => setEditing(false)} className="min-h-10 text-sm">
              Ακύρωση
            </GhostButton>
            {mine?.comment && (
              <button
                type="button"
                onClick={() => save(null)}
                className="min-h-10 px-3 text-sm font-semibold text-error"
              >
                Διαγραφή
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

/** Δωρεάν τρόποι επικοινωνίας: απλά links που ανοίγει το κινητό. */
export function ContactLinks({ phone, text }: { phone: string; text?: string }) {
  const digits = phone.replace(/[^\d]/g, '')
  const q = text ? `?text=${encodeURIComponent(text)}` : ''
  const link =
    'inline-flex min-h-9 items-center gap-1.5 rounded-full border border-control px-3 text-[13px] font-semibold text-ink no-underline'
  return (
    <div className="flex flex-wrap gap-1.5">
      <a className={link} href={`tel:${phone}`}>
        <PhoneIcon /> Κλήση
      </a>
      <a className={link} href={`https://wa.me/${digits}${q}`} target="_blank" rel="noopener noreferrer">
        WhatsApp
      </a>
      <a className={link} href={`viber://chat?number=%2B${digits}`}>
        Viber
      </a>
    </div>
  )
}
