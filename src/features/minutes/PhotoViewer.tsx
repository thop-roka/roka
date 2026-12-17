/**
 * Προβολή μιας σελίδας πρακτικών σε όλη την οθόνη.
 * Σύρσιμο αριστερά/δεξιά για την επόμενη/προηγούμενη σελίδα. Μεγέθυνση με δύο δάχτυλα, διπλό πάτημα
 * ή κουμπί, και μετά μετακίνηση με το δάχτυλο. Τη μεγέθυνση την κάνουμε εμείς και όχι ο browser,
 * ώστε να μεγαλώνει μόνο η εικόνα και να μένουν στη θέση τους τα κουμπιά.
 */
import * as Dialog from '@radix-ui/react-dialog'
import clsx from 'clsx'
import { useRef, useState, type PointerEvent } from 'react'
import type { MinutesPhoto } from '../../domain/types'
import { ChevronLeftIcon, ChevronRightIcon, CloseIcon, ZoomInIcon, ZoomOutIcon } from '../../ui/icons'
import { clampView, distance, FIT, middle, zoomAt, type Point, type View } from './zoom'

const ZOOM = 2.5
const SWIPE_PX = 50
const TAP_PX = 10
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
  const [view, setView] = useState<View>(FIT)
  const zoomed = view.scale > 1
  const stage = useRef<HTMLDivElement>(null)
  const image = useRef<HTMLImageElement>(null)
  /** Τα δάχτυλα που ακουμπούν τώρα την εικόνα. */
  const fingers = useRef(new Map<number, Point>())
  /** Πού ξεκίνησε η κίνηση. `null` αν έγινε με δύο δάχτυλα: δεν μετρά για σύρσιμο ή πάτημα. */
  const start = useRef<Point | null>(null)
  const lastTap = useRef(0)

  function go(next: number) {
    if (next < 0 || next >= photos.length) return
    setView(FIT)
    onIndexChange(next)
  }

  function change(update: (v: View) => View) {
    const box = stage.current
    const img = image.current
    if (!box || !img) return
    const imageSize = { width: img.offsetWidth, height: img.offsetHeight }
    const stageSize = { width: box.clientWidth, height: box.clientHeight }
    setView((v) => clampView(update(v), imageSize, stageSize))
  }

  function toggleZoom(at: Point = { x: 0, y: 0 }) {
    change((v) => (v.scale > 1 ? FIT : zoomAt(v, ZOOM, at)))
  }

  /** Η θέση του δαχτύλου, με αρχή το κέντρο της οθόνης προβολής. */
  function pointOf(e: PointerEvent<HTMLDivElement>): Point {
    const box = e.currentTarget.getBoundingClientRect()
    return { x: e.clientX - box.left - box.width / 2, y: e.clientY - box.top - box.height / 2 }
  }

  function onPointerDown(e: PointerEvent<HTMLDivElement>) {
    if (fingers.current.size >= 2) return
    e.currentTarget.setPointerCapture?.(e.pointerId)
    const p = pointOf(e)
    fingers.current.set(e.pointerId, p)
    start.current = fingers.current.size === 1 ? p : null
  }

  function onPointerMove(e: PointerEvent<HTMLDivElement>) {
    const before = fingers.current.get(e.pointerId)
    if (!before) return
    const now = pointOf(e)
    fingers.current.set(e.pointerId, now)
    const other = [...fingers.current].find(([id]) => id !== e.pointerId)?.[1]
    if (other) {
      const ratio = distance(now, other) / Math.max(distance(before, other), 1)
      change((v) => zoomAt(v, v.scale * ratio, middle(before, other), middle(now, other)))
    } else {
      // Χωρίς μεγέθυνση δεν κουνιέται τίποτα: τα όρια της εικόνας την κρατούν στο κέντρο.
      change((v) => ({ ...v, x: v.x + now.x - before.x, y: v.y + now.y - before.y }))
    }
  }

  function onPointerUp(e: PointerEvent<HTMLDivElement>) {
    if (!fingers.current.delete(e.pointerId)) return
    const from = start.current
    if (!from || fingers.current.size > 0) return
    start.current = null
    const to = pointOf(e)
    const dx = to.x - from.x
    const dy = to.y - from.y
    // Με μεγέθυνση το σύρσιμο μετακινεί την εικόνα, δεν αλλάζει σελίδα.
    if (!zoomed && Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(dy)) {
      go(dx < 0 ? i + 1 : i - 1)
      return
    }
    if (distance(from, to) > TAP_PX) return
    const now = Date.now()
    if (now - lastTap.current < DOUBLE_TAP_MS) {
      lastTap.current = 0
      toggleZoom(to)
    } else {
      lastTap.current = now
    }
  }

  function onPointerCancel(e: PointerEvent<HTMLDivElement>) {
    fingers.current.delete(e.pointerId)
    start.current = null
  }

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(o) => {
        if (!o) {
          setView(FIT)
          fingers.current.clear()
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
          className="fixed inset-0 z-[55] flex flex-col bg-viewer text-white outline-none"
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
            ref={stage}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerCancel}
            onWheel={(e) => zoomed && change((v) => ({ ...v, x: v.x - e.deltaX, y: v.y - e.deltaY }))}
            className={clsx(
              'relative flex min-h-0 flex-1 touch-none items-center justify-center overflow-hidden select-none',
              zoomed && 'cursor-grab',
            )}
          >
            {photo && (
              <img
                key={photo.id}
                ref={image}
                src={photo.url}
                alt={`Σελίδα ${i + 1} των πρακτικών`}
                draggable={false}
                className="max-h-full max-w-full object-contain"
                style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})` }}
              />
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
