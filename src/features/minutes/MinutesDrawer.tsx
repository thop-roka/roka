/**
 * «Τα πρακτικά του Δημήτρη»: συρτάρι από αριστερά με τη φωτογραφία των πρακτικών της τελευταίας πρόβας.
 * Κάθε μέλος ανεβάζει φωτογραφία. Η εικόνα μικραίνει στο κινητό πριν ανέβει.
 */
import { addDays, subWeeks } from 'date-fns'
import { useRef, useState } from 'react'
import { config } from '../../config'
import { useLatestMinutes, useRehearsals, useUploadMinutes } from '../../data/hooks'
import { genitive } from '../../domain/greek'
import { DAY_LABEL, dayKeyOf, formatLongDate, toIso } from '../../domain/week'
import { Avatar, PrimaryButton, Sheet } from '../../ui/components'
import { UploadIcon } from '../../ui/icons'
import { publicUrl } from '../../ui/photos'
import { errorMessage, useToast } from '../../ui/toast'
import { useToday } from '../../ui/today'

const longDay = (date: string) => {
  const d = dayKeyOf(date)
  return `${d ? DAY_LABEL[d] + ' ' : ''}${formatLongDate(date)}`
}

export function MinutesDrawer({
  open,
  onOpenChange,
  meId,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  meId: string
}) {
  const today = useToday()
  const todayIso = toIso(today)
  const latest = useLatestMinutes(toIso(addDays(today, 1)), open)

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
      {latest.isLoading && <p className="text-muted">Φόρτωση…</p>}
      {latest.error && <p className="text-warn">Δεν φόρτωσαν τα πρακτικά.</p>}
      {latest.data === null && <p className="text-muted">Δεν έχουν ανέβει πρακτικά ακόμα.</p>}
      {latest.data && (
        <section className="flex flex-col gap-3">
          <h3 className="m-0 text-base font-extrabold">Πρόβα {longDay(latest.data.rehearsalDate)}</h3>
          {latest.data.photos.map((p) => (
            <figure key={p.id} className="m-0 flex flex-col gap-1.5">
              <a
                href={p.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Άνοιγμα σε πλήρες μέγεθος"
              >
                <img
                  src={p.url}
                  alt="Φωτογραφία πρακτικών"
                  className="w-full rounded-2xl border border-line"
                />
              </a>
              {p.text && <figcaption className="text-sm text-ink-2">{p.text}</figcaption>}
            </figure>
          ))}
        </section>
      )}

      {target && <UploadMinutes rehearsalId={target.id} rehearsalDate={target.date} meId={meId} />}
    </Sheet>
  )
}

function UploadMinutes({
  rehearsalId,
  rehearsalDate,
  meId,
}: {
  rehearsalId: string
  rehearsalDate: string
  meId: string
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
