/**
 * Προβολή μιας σελίδας πρακτικών σε όλη την οθόνη.
 * Σύρσιμο αριστερά/δεξιά για την επόμενη/προηγούμενη σελίδα, διπλό πάτημα ή κουμπί για μεγέθυνση,
 * και μετά μετακίνηση με το δάχτυλο. Το «τσίμπημα» του κινητού δουλεύει επίσης.
 */
import * as Dialog from '@radix-ui/react-dialog'
import clsx from 'clsx'
import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react'
import type { MinutesPhoto } from '../../domain/types'
import { ChevronLeftIcon, ChevronRightIcon, CloseIcon, ZoomInIcon, ZoomOutIcon } from '../../ui/icons'

const ZOOM = 2.5
const SWIPE_PX = 50
const DOUBLE_TAP_MS = 300

export function PhotoViewer({
  photos,
  index,
  onIndexChange,
  onClose,
  title,
}: {
  photos: MinutesPhoto[]
  /** Η σελίδα που φαίνεται. `null` = κλειστό. */
  index: number | null
  onIndexChange: (index: number) => void
  onClose: () => void
  title: string
}) {
  const open = index !== null && photos.length > 0
  const i = Math.min(index ?? 0, Math.max(photos.length - 1, 0))
  const photo = photos[i]
  const [zoomed, setZoomed] = useState(false)
  const scroller = useRef<HTMLDivElement>(null)
  // Πού πατήθηκε η εικόνα (0–1), για να μεγεθύνει εκεί.
  const focus = useRef({ x: 0.5, y: 0.5 })
  const pointer = useRef<{ x: number; y: number } | null>(null)
  const lastTap = useRef(0)

  useLayoutEffect(() => {
    const el = scroller.current
    if (!el || !zoomed) return
    el.scrollLeft = focus.current.x * el.scrollWidth - el.clientWidth / 2
    el.scrollTop = focus.current.y * el.scrollHeight - el.clientHeight / 2
  }, [zoomed, i])

  function go(next: number) {
    if (next < 0 || next >= photos.length) return
    setZoomed(false)
    onIndexChange(next)
  }

  function toggleZoom(at?: { x: number; y: number }) {
    focus.current = at ?? { x: 0.5, y: 0.5 }
    setZoomed((z) => !z)
  }

  function onPointerDown(e: PointerEvent) {
    pointer.current = { x: e.clientX, y: e.clientY }
  }

  function onPointerUp(e: PointerEvent<HTMLImageElement | HTMLDivElement>) {
    const start = pointer.current
    pointer.current = null
    if (!start) return
    const dx = e.clientX - start.x
    const dy = e.clientY - start.y
    // Με μεγέθυνση (δική μας ή του κινητού) το σύρσιμο μετακινεί την εικόνα, δεν αλλάζει σελίδα.
    const pinched = (window.visualViewport?.scale ?? 1) > 1.01
    if (!zoomed && !pinched && Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(dy)) {
      go(dx < 0 ? i + 1 : i - 1)
      return
    }
    if (Math.abs(dx) > 10 || Math.abs(dy) > 10) return
    const now = Date.now()
    if (now - lastTap.current < DOUBLE_TAP_MS) {
      lastTap.current = 0
      const img = (e.target as HTMLElement).closest('img')
      const box = img?.getBoundingClientRect()
      toggleZoom(
        box && box.width > 0
          ? { x: (e.clientX - box.left) / box.width, y: (e.clientY - box.top) / box.height }
          : undefined,
      )
    } else {
      lastTap.current = now
    }
  }

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(o) => {
        if (!o) {
          setZoomed(false)
          onClose()
        }
      }}
    >
      <Dialog.Portal>
        <Dialog.Content
          aria-describedby={undefined}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') go(i + 1)
            if (e.key === 'ArrowLeft') go(i - 1)
          }}
          className="fixed inset-0 z-[55] flex flex-col bg-[#0f1411] text-white outline-none"
        >
          <div className="flex items-center gap-3 px-4 pt-[max(env(safe-area-inset-top),12px)] pb-2">
            <Dialog.Title className="m-0 flex flex-1 flex-col leading-tight">
              <span className="text-[13px] font-semibold text-white/70">{title}</span>
              <span className="text-base font-extrabold">
                Σελίδα {i + 1} από {photos.length}
              </span>
            </Dialog.Title>
            <Dialog.Close
              aria-label="Κλείσιμο φωτογραφίας"
              className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-white/15"
            >
              <CloseIcon />
            </Dialog.Close>
          </div>

          <div
            ref={scroller}
            onPointerDown={onPointerDown}
            onPointerUp={onPointerUp}
            onPointerCancel={() => (pointer.current = null)}
            className={clsx(
              'relative min-h-0 flex-1 select-none',
              zoomed ? 'overflow-auto' : 'overflow-hidden',
            )}
          >
            {photo && (
              <div
                className={clsx('flex items-center justify-center', zoomed ? 'min-h-full' : 'h-full p-2')}
                style={zoomed ? { width: `${ZOOM * 100}%` } : undefined}
              >
                <img
                  key={photo.id}
                  src={photo.url}
                  alt={`Σελίδα ${i + 1} των πρακτικών`}
                  draggable={false}
                  className={clsx(zoomed ? 'h-auto w-full' : 'max-h-full max-w-full object-contain')}
                />
              </div>
            )}
          </div>

          <div className="flex flex-col gap-2 px-4 pt-2 pb-[max(env(safe-area-inset-bottom),14px)]">
            {photo?.text && (
              <p className="m-0 max-h-20 overflow-y-auto text-sm text-white/85">{photo.text}</p>
            )}
            {photos.length > 1 && (
              <div className="flex justify-center gap-2 overflow-x-auto" aria-label="Σελίδες">
                {photos.map((p, n) => (
                  <button
                    key={p.id}
                    type="button"
                    aria-label={`Σελίδα ${n + 1}`}
                    aria-current={n === i ? 'true' : undefined}
                    onClick={() => go(n)}
                    className={clsx(
                      'h-14 w-11 flex-none overflow-hidden rounded-lg border-2',
                      n === i ? 'border-white' : 'border-transparent opacity-60',
                    )}
                  >
                    <img src={p.url} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
            <div className="flex items-center justify-between gap-2">
              <ViewerButton label="Προηγούμενη σελίδα" disabled={i === 0} onClick={() => go(i - 1)}>
                <ChevronLeftIcon />
              </ViewerButton>
              <ViewerButton label={zoomed ? 'Σμίκρυνση' : 'Μεγέθυνση'} onClick={() => toggleZoom()}>
                {zoomed ? <ZoomOutIcon /> : <ZoomInIcon />}
              </ViewerButton>
              {photo && (
                <a
                  href={photo.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-11 items-center rounded-full bg-white/15 px-4 text-sm font-bold text-white no-underline"
                >
                  Αρχικό αρχείο
                </a>
              )}
              <ViewerButton
                label="Επόμενη σελίδα"
                disabled={i >= photos.length - 1}
                onClick={() => go(i + 1)}
              >
                <ChevronRightIcon />
              </ViewerButton>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

function ViewerButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string
  disabled?: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-white/15 disabled:opacity-30"
    >
      {children}
    </button>
  )
}
