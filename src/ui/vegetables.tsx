/**
 * Τα ζωγραφιστά λαχανικά (design/vegetables): άλλα κουνιούνται στη θέση τους, άλλα πλανιούνται στην οθόνη.
 * Είναι διακοσμητικά: δεν πιάνουν κλικ και δεν τα διαβάζει ο αναγνώστης οθόνης.
 * Το κούνημα είναι στο index.css («Λαχανικά»), η αναπήδηση στο bounce.ts.
 */
import clsx from 'clsx'
import { useLayoutEffect, useRef } from 'react'
import aubergine from '../assets/vegetables/aubergine.webp'
import beetroot from '../assets/vegetables/beetroot.webp'
import broccoli from '../assets/vegetables/broccoli.webp'
import carrot from '../assets/vegetables/carrot.webp'
import courgette from '../assets/vegetables/courgette.webp'
import pepper from '../assets/vegetables/pepper.webp'
import tomato from '../assets/vegetables/tomato.webp'
import { step, type Body } from './bounce'

const STILL = { beetroot, carrot, tomato }

/** Λαχανικό που κουνιέται απαλά στη θέση του. Με διαφορετικό `delay` δεν κουνιούνται όλα μαζί. */
export function WigglingVegetable({
  name,
  height,
  delay = 0,
  className,
}: {
  name: keyof typeof STILL
  height: number
  /** Δευτερόλεπτα. */
  delay?: number
  className?: string
}) {
  return (
    <img
      src={STILL[name]}
      alt=""
      aria-hidden="true"
      draggable={false}
      className={clsx('veg-wiggle pointer-events-none select-none', className)}
      style={{ height, width: 'auto', animationDelay: `${delay}s` }}
    />
  )
}

/** Θέση εκκίνησης (0–1 της οθόνης) και ταχύτητα (px ανά δευτερόλεπτο) για το καθένα. */
const FLOATING = [
  { src: broccoli, size: 64, startX: 0.1, startY: 0.75, vx: 24, vy: -19 },
  { src: aubergine, size: 58, startX: 0.85, startY: 0.3, vx: -20, vy: 26 },
  { src: courgette, size: 70, startX: 0.55, startY: 0.9, vx: -27, vy: -17 },
  { src: pepper, size: 50, startX: 0.3, startY: 0.15, vx: 22, vy: 28 },
]

/** Λαχανικά που πλανιούνται αργά και αναπηδούν στις άκρες της οθόνης, πίσω από το περιεχόμενο. */
export function FloatingVegetables() {
  const box = useRef<HTMLDivElement>(null)

  // Η θέση γράφεται κατευθείαν στο στοιχείο: κανένα render του React σε κάθε καρέ.
  useLayoutEffect(() => {
    const el = box.current
    if (!el || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const images = [...el.children] as HTMLElement[]
    let width = el.clientWidth
    let height = el.clientHeight
    const measure = () => {
      width = el.clientWidth
      height = el.clientHeight
    }
    let bodies: Body[] = FLOATING.map((v) => ({
      x: v.startX * (width - v.size),
      y: v.startY * (height - v.size),
      vx: v.vx,
      vy: v.vy,
    }))
    const draw = () =>
      bodies.forEach((b, i) => {
        // Η κλίση ακολουθεί τη θέση, οπότε αλλάζει κι αυτή ομαλά.
        const tilt = 25 * Math.sin((b.x + b.y) / 90)
        images[i].style.transform = `translate3d(${b.x}px, ${b.y}px, 0) rotate(${tilt}deg)`
      })
    draw()

    let last: number | undefined
    let frame = requestAnimationFrame(function tick(now) {
      const seconds = last === undefined ? 0 : (now - last) / 1000
      last = now
      bodies = bodies.map((b, i) => step(b, seconds, width - FLOATING[i].size, height - FLOATING[i].size))
      draw()
      frame = requestAnimationFrame(tick)
    })
    window.addEventListener('resize', measure)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', measure)
    }
  }, [])

  return (
    <div
      ref={box}
      aria-hidden="true"
      className="veg-float pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      {FLOATING.map((v) => (
        <img
          key={v.src}
          src={v.src}
          alt=""
          draggable={false}
          className="absolute top-0 left-0 object-contain will-change-transform"
          style={{ width: v.size, height: v.size }}
        />
      ))}
    </div>
  )
}
