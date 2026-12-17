/** Καθαριότητα: χρειάζονται τουλάχιστον 2 «Ναι». Το «Ίσως» είναι μικρό, κάτω από το Ναι/Όχι. */
import clsx from 'clsx'
import { useSetCleaning } from '../../data/hooks'
import { cleaningOf, cleaningSummary, missingText } from '../../domain/rules'
import type { CleaningStatus, Member, RehearsalBundle } from '../../domain/types'
import { Badge, type PillVariant } from '../../ui/components'
import { ArrowLeftIcon, BroomIcon, CheckIcon } from '../../ui/icons'
import { errorMessage, useToast } from '../../ui/toast'
import { NameGroup } from './NameGroup'

export function CleaningBox({
  bundle,
  meId,
  members,
  variantOf,
}: {
  bundle: RehearsalBundle
  meId: string
  members: Map<string, Member>
  variantOf: (memberId: string) => PillVariant
}) {
  const { rehearsal } = bundle
  const setCleaning = useSetCleaning()
  const toast = useToast()
  const mine = cleaningOf(bundle, meId)
  const summary = cleaningSummary(bundle)

  // Αν κάποιο άτομο άφησε σχόλιο στην εμψύχωση/στα ηθοποιά, φαίνεται και εδώ.
  const otherComment = (memberId: string) => {
    const p = bundle.participations.find((x) => x.memberId === memberId && x.status === 'yes' && x.comment)
    if (!p?.comment) return undefined
    return { label: p.role === 'facilitator' ? 'Στην εμψύχωση' : 'Στα ηθοποιά', text: p.comment }
  }
  const entries = (status: CleaningStatus) =>
    bundle.cleaning
      .filter((c) => c.status === status)
      .map((c) => ({
        memberId: c.memberId,
        comment: c.comment,
        otherComment: otherComment(c.memberId),
        maybe: c.status === 'maybe',
      }))

  function set(status: CleaningStatus) {
    setCleaning.mutate(
      { rehearsalId: rehearsal.id, memberId: meId, status: mine === status ? 'no' : status },
      { onError: (e) => toast(errorMessage(e)) },
    )
  }

  return (
    <section
      aria-label="Καθαριότητα"
      className={clsx(
        'grid grid-cols-[1fr_auto] gap-x-3 gap-y-2 rounded-2xl border p-3',
        summary.covered ? 'border-leaf-line bg-leaf-wash' : 'border-alert-line bg-alert-wash',
      )}
    >
      {/* Ο τίτλος πιάνει όλο το πλάτος, ώστε το ✓ να χωρά δίπλα του. */}
      <div className="col-span-2 flex items-center gap-2 whitespace-nowrap">
        <BroomIcon />
        <h3 className="m-0 text-[15px] font-extrabold">Καθαριότητα {rehearsal.cleaningAt}</h3>
        <Badge tone={summary.covered ? 'ok' : 'warn'}>
          {summary.covered ? `${summary.yes.length} ✓` : missingText(summary.missing)}
        </Badge>
      </div>
      <div className="flex flex-col gap-2">
        {bundle.cleaning.every((c) => c.status === 'no') && (
          <span className="text-sm text-muted">Κανένα άτομο ακόμα</span>
        )}
        <NameGroup
          kind="cleaning"
          rehearsalId={rehearsal.id}
          rows={[{ entries: [...entries('yes'), ...entries('maybe')] }]}
          meId={meId}
          members={members}
          variantOf={variantOf}
        />
      </div>
      {/* Μικρά κουμπιά δίπλα δίπλα, για να μη μεγαλώνει το κουτί. Πατημένο ξανά → «Όχι». */}
      <div className="flex items-start gap-1">
        <button
          type="button"
          aria-pressed={mine === 'yes'}
          aria-label={mine === 'yes' ? 'Δεν μπορώ για καθαριότητα' : 'Μπαίνω στην καθαριότητα'}
          disabled={setCleaning.isPending}
          onClick={() => set('yes')}
          className={clsx(
            'flex min-h-8 items-center gap-1 rounded-full border-[1.5px] px-2.5 text-[13px] font-bold disabled:opacity-40',
            mine === 'yes' ? 'border-leaf bg-leaf text-white' : 'border-control-2 bg-white text-ink',
          )}
        >
          {mine === 'yes' ? <CheckIcon size={14} /> : <ArrowLeftIcon size={14} />}
          Ναι
        </button>
        <button
          type="button"
          aria-pressed={mine === 'maybe'}
          disabled={setCleaning.isPending}
          onClick={() => set('maybe')}
          className={clsx(
            'min-h-8 rounded-full border-[1.5px] px-2.5 text-[13px] font-bold disabled:opacity-40',
            mine === 'maybe'
              ? 'border-orange bg-orange-soft text-orange-ink'
              : 'border-dashed border-control-2 bg-white text-ink-2',
          )}
        >
          Ίσως
        </button>
      </div>
    </section>
  )
}
