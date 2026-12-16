/**
 * «Τα πρακτικά του Δημήτρη»: συρτάρι από αριστερά με τα πρακτικά των προβών.
 * Ξεκινά από την πιο πρόσφατη πρόβα με πρακτικά. Με τα βελάκια (ή τη λίστα) πας σε παλιότερες.
 * Πατώντας μια σελίδα ανοίγει σε όλη την οθόνη. Κάθε σελίδα σβήνεται, με ερώτηση πρώτα.
 * Κάθε μέλος ανεβάζει φωτογραφίες. Η εικόνα μικραίνει στο κινητό πριν ανέβει.
 */
import { subWeeks } from 'date-fns'
import { useRef, useState } from 'react'
import { config } from '../../config'
import {
  useDeleteMinutesPhoto,
  useMembers,
  useMinutesIndex,
  useMinutesPhotos,
  useRehearsals,
  useUploadMinutes,
} from '../../data/hooks'
import { genitive } from '../../domain/greek'
import type { MinutesPhoto } from '../../domain/types'
import { DAY_LABEL, dayKeyOf, formatLongDate, toIso } from '../../domain/week'
import { Avatar, ConfirmDialog, PrimaryButton, RoundIconButton, Sheet } from '../../ui/components'
import { ChevronLeftIcon, ChevronRightIcon, TrashIcon, UploadIcon } from '../../ui/icons'
import { publicUrl } from '../../ui/photos'
import { errorMessage, useToast } from '../../ui/toast'
import { useToday } from '../../ui/today'
import { PhotoViewer } from './PhotoViewer'

const longDay = (date: string) => {
  const d = dayKeyOf(date)
  return `${d ? DAY_LABEL[d] + ' ' : ''}${formatLongDate(date)}`
}

export function MinutesDrawer({
  open,
  onOpenChange,
  meId,
  rehearsalId,
  onSelect,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  meId: string
  /** Η πρόβα που φαίνεται. Χωρίς τιμή: η πιο πρόσφατη με πρακτικά. */
  rehearsalId?: string
  onSelect: (rehearsalId: string) => void
}) {
  const today = useToday()
  const todayIso = toIso(today)
  const index = useMinutesIndex(open)
  const entries = index.data ?? []
  const at = Math.max(
    entries.findIndex((e) => e.rehearsalId === rehearsalId),
    0,
  )
  const current = entries[at]
  const older = entries[at + 1]
  const newer = at > 0 ? entries[at - 1] : undefined

  // Τα πρακτικά ανεβαίνουν στην πιο πρόσφατη πρόβα που έχει γίνει (σήμερα ή πριν).
  const recent = useRehearsals(toIso(subWeeks(today, 3)), todayIso)
  const target = [...(recent.data ?? [])].reverse().find((b) => !b.rehearsal.cancelled)?.rehearsal

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      side="left"
      title={`Τα πρακτικά του ${genitive(config.minutesOwner)}`}
      header={<Avatar src={publicUrl(config.minutesOwnerPhoto)} name={config.minutesOwner} size={52} />}
    >
      {index.isLoading && <p className="text-muted">Φόρτωση…</p>}
      {index.error && <p className="text-warn">Δεν φόρτωσαν τα πρακτικά.</p>}
      {index.data && entries.length === 0 && <p className="text-muted">Δεν έχουν ανέβει πρακτικά ακόμα.</p>}
      {current && (
        <>
          <div className="flex items-center gap-2">
            <RoundIconButton
              aria-label="Παλαιότερα πρακτικά"
              disabled={!older}
              onClick={() => older && onSelect(older.rehearsalId)}
            >
              <ChevronLeftIcon />
            </RoundIconButton>
            <select
              aria-label="Πρακτικά πρόβας"
              value={current.rehearsalId}
              onChange={(e) => onSelect(e.target.value)}
              className="min-h-11 min-w-0 flex-1 rounded-full border border-control bg-white px-3 text-center text-[15px] font-extrabold"
            >
              {entries.map((e) => (
                <option key={e.rehearsalId} value={e.rehearsalId}>
                  {longDay(e.rehearsalDate)}
                </option>
              ))}
            </select>
            <RoundIconButton
              aria-label="Νεότερα πρακτικά"
              disabled={!newer}
              onClick={() => newer && onSelect(newer.rehearsalId)}
            >
              <ChevronRightIcon />
            </RoundIconButton>
          </div>
          <MinutesPages
            key={current.rehearsalId}
            rehearsalId={current.rehearsalId}
            dateLabel={longDay(current.rehearsalDate)}
          />
        </>
      )}

      {target && (
        <UploadMinutes
          rehearsalId={target.id}
          rehearsalDate={target.date}
          meId={meId}
          onUploaded={() => onSelect(target.id)}
        />
      )}
    </Sheet>
  )
}

/** Οι σελίδες μιας πρόβας: μικρογραφίες που ανοίγουν σε όλη την οθόνη, με κουμπί διαγραφής. */
function MinutesPages({ rehearsalId, dateLabel }: { rehearsalId: string; dateLabel: string }) {
  const title = `Πρόβα ${dateLabel}`
  const photos = useMinutesPhotos(rehearsalId)
  const members = useMembers()
  const remove = useDeleteMinutesPhoto()
  const toast = useToast()
  const [viewing, setViewing] = useState<number | null>(null)
  const [deleting, setDeleting] = useState<{ photo: MinutesPhoto; page: number } | null>(null)
  const list = photos.data ?? []
  const nameOf = (id: string | null) => members.data?.find((m) => m.id === id)?.name

  async function confirmDelete() {
    if (!deleting) return
    try {
      await remove.mutateAsync(deleting.photo.id)
      toast(`Η σελίδα ${deleting.page} διαγράφηκε.`)
      setDeleting(null)
    } catch (e) {
      toast(errorMessage(e))
    }
  }

  return (
    <section className="flex flex-col gap-3" aria-label={title}>
      {photos.isLoading && <p className="text-muted">Φόρτωση…</p>}
      {photos.error && <p className="text-warn">Δεν φόρτωσαν οι φωτογραφίες.</p>}
      {list.length > 1 && (
        <p className="m-0 text-[13px] text-muted">{list.length} σελίδες · πάτα μία για να τη δεις μεγάλη</p>
      )}
      <ul className="m-0 grid list-none grid-cols-2 gap-2.5 p-0">
        {list.map((p, n) => {
          const by = nameOf(p.uploadedBy)
          return (
            <li key={p.id} className={list.length === 1 ? 'col-span-2' : undefined}>
              <figure className="m-0 flex flex-col gap-1">
                <button
                  type="button"
                  aria-label={`Άνοιγμα σελίδας ${n + 1} σε όλη την οθόνη`}
                  onClick={() => setViewing(n)}
                  className="relative block overflow-hidden rounded-2xl border border-line bg-ground p-0"
                >
                  <img
                    src={p.url}
                    alt={`Σελίδα ${n + 1} των πρακτικών`}
                    loading="lazy"
                    className={list.length === 1 ? 'block w-full' : 'block aspect-[3/4] w-full object-cover'}
                  />
                  <span className="absolute top-1.5 left-1.5 rounded-full bg-ink/75 px-2 py-0.5 text-xs font-bold text-white">
                    {n + 1}
                  </span>
                </button>
                <div className="flex items-center gap-1">
                  <figcaption className="min-w-0 flex-1 truncate text-xs text-muted">
                    {by ? `από ${by}` : `Σελίδα ${n + 1}`}
                  </figcaption>
                  <button
                    type="button"
                    aria-label={`Διαγραφή σελίδας ${n + 1}`}
                    onClick={() => setDeleting({ photo: p, page: n + 1 })}
                    className="flex h-9 w-9 flex-none items-center justify-center rounded-full text-danger hover:bg-danger-soft"
                  >
                    <TrashIcon size={18} />
                  </button>
                </div>
              </figure>
            </li>
          )
        })}
      </ul>
      {/* Η σημείωση φαίνεται σε όλο το πλάτος, όχι στριμωγμένη κάτω από μια μικρογραφία. */}
      {list
        .filter((p) => p.text)
        .map((p) => (
          <p key={p.id} className="m-0 rounded-2xl bg-ground px-3 py-2 text-sm text-ink-2">
            {p.text}
          </p>
        ))}

      <PhotoViewer
        photos={list}
        index={viewing}
        onIndexChange={setViewing}
        onClose={() => setViewing(null)}
        title={title}
      />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Διαγραφή σελίδας;"
        description={
          deleting && (
            <>
              Είσαι σίγουρο; Η <b>σελίδα {deleting.page}</b> από τα πρακτικά της πρόβας {dateLabel} θα σβηστεί
              για όλη την ομάδα και δεν επανέρχεται.
            </>
          )
        }
        confirmLabel={remove.isPending ? 'Διαγραφή…' : 'Ναι, διαγραφή'}
        busy={remove.isPending}
        onConfirm={confirmDelete}
      />
    </section>
  )
}

function UploadMinutes({
  rehearsalId,
  rehearsalDate,
  meId,
  onUploaded,
}: {
  rehearsalId: string
  rehearsalDate: string
  meId: string
  onUploaded: () => void
}) {
  const input = useRef<HTMLInputElement>(null)
  const [files, setFiles] = useState<File[]>([])
  const [text, setText] = useState('')
  const [preparing, setPreparing] = useState(false)
  const upload = useUploadMinutes()
  const toast = useToast()

  async function send() {
    if (!files.length) return
    setPreparing(true)
    try {
      // Η βιβλιοθήκη φορτώνει μόνο όταν χρειαστεί, για να μένει μικρή η αρχική σελίδα.
      const { default: imageCompression } = await import('browser-image-compression')
      // Μία μία, με τη σειρά επιλογής, ώστε οι σελίδες να μένουν στη σωστή σειρά.
      for (const [i, file] of files.entries()) {
        const small = await imageCompression(file, {
          maxSizeMB: 1,
          maxWidthOrHeight: 2000,
          useWebWorker: true,
        })
        const note = i === 0 ? text.trim() || undefined : undefined
        await upload.mutateAsync({ rehearsalId, file: small, memberId: meId, text: note })
      }
      toast('Τα πρακτικά ανέβηκαν. Ευχαριστούμε!')
      onUploaded()
      setFiles([])
      setText('')
    } catch (e) {
      toast(errorMessage(e))
    } finally {
      setPreparing(false)
    }
  }

  return (
    <section className="mt-auto flex flex-col gap-2.5 rounded-2xl border border-line bg-ground p-3">
      <h3 className="m-0 text-[15px] font-extrabold">Ανέβασε πρακτικά για {longDay(rehearsalDate)}</h3>
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple
        className="sr-only"
        aria-label="Φωτογραφίες πρακτικών"
        onChange={(e) => setFiles([...(e.target.files ?? [])])}
      />
      <button
        type="button"
        onClick={() => input.current?.click()}
        className="flex min-h-12 items-center justify-center gap-2 rounded-2xl border-[1.5px] border-dashed border-control bg-white font-bold"
      >
        <UploadIcon />{' '}
        {files.length === 0
          ? 'Διάλεξε φωτογραφίες (όλες τις σελίδες)'
          : files.length === 1
            ? '1 φωτογραφία'
            : `${files.length} φωτογραφίες`}
      </button>
      {files.length > 0 && (
        <>
          <label htmlFor="minutes-text" className="text-[13px] font-semibold text-ink-2">
            Σημείωση (προαιρετικά)
          </label>
          <textarea
            id="minutes-text"
            rows={2}
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="resize-none rounded-xl border border-control bg-white px-2.5 py-2 text-[15px]"
          />
          <PrimaryButton onClick={send} disabled={preparing}>
            {preparing ? 'Ανεβαίνει…' : 'Ανέβασμα'}
          </PrimaryButton>
        </>
      )}
    </section>
  )
}
