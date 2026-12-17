/** «Διαγραφή πρόβας» και «Επαναφορά», για όσα άτομα επιτρέπεται (member.canCancelRehearsals). */
import { useState } from 'react'
import { useSetRehearsalCancelled } from '../../data/hooks'
import { ConfirmDialog } from '../../ui/components'
import { errorMessage, useToast } from '../../ui/toast'

export function CancelRehearsal({
  rehearsalId,
  cancelled,
  dateLabel,
}: {
  rehearsalId: string
  cancelled: boolean
  dateLabel: string
}) {
  const [asking, setAsking] = useState(false)
  const setCancelled = useSetRehearsalCancelled()
  const toast = useToast()

  function save(value: boolean) {
    setCancelled.mutate(
      { rehearsalId, cancelled: value },
      {
        onSuccess: () => {
          setAsking(false)
          toast(value ? 'Η πρόβα διαγράφηκε.' : 'Η πρόβα επανήλθε.')
        },
        onError: (e) => toast(errorMessage(e)),
      },
    )
  }

  return (
    <>
      <button
        type="button"
        disabled={setCancelled.isPending}
        onClick={() => (cancelled ? save(false) : setAsking(true))}
        className={
          cancelled
            ? 'min-h-9 self-start text-[13px] font-bold text-leaf-ink underline disabled:opacity-45'
            : 'min-h-9 self-center text-[13px] font-bold text-danger underline disabled:opacity-45'
        }
      >
        {cancelled ? 'Επαναφορά πρόβας' : 'Διαγραφή πρόβας'}
      </button>
      <ConfirmDialog
        open={asking}
        onOpenChange={setAsking}
        title="Διαγραφή πρόβας;"
        description={
          <>
            Είσαι σίγουρο; Η πρόβα <b>{dateLabel}</b> δεν θα γίνει, για όλη την ομάδα. Μπορείς να την
            επαναφέρεις αργότερα.
          </>
        }
        confirmLabel="Διαγραφή"
        busy={setCancelled.isPending}
        onConfirm={() => save(true)}
      />
    </>
  )
}
