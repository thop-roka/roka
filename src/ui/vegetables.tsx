/**
 * Τα ζωγραφιστά λαχανικά (design/vegetables): άλλα κουνιούνται στη θέση τους, άλλα πλανιούνται στην οθόνη.
 * Είναι διακοσμητικά: δεν πιάνουν κλικ και δεν τα διαβάζει ο αναγνώστης οθόνης.
 * Η κίνηση είναι στο index.css («Λαχανικά»).
 */
import clsx from 'clsx'
import type { CSSProperties } from 'react'
import aubergine from '../assets/vegetables/aubergine.webp'
import beetroot from '../assets/vegetables/beetroot.webp'
import broccoli from '../assets/vegetables/broccoli.webp'
import carrot from '../assets/vegetables/carrot.webp'
import courgette from '../assets/vegetables/courgette.webp'
import pepper from '../assets/vegetables/pepper.webp'
import tomato from '../assets/vegetables/tomato.webp'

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

/**
 * Οριζόντια και κάθετη κίνηση έχουν άλλη διάρκεια (δευτερόλεπτα), οπότε η διαδρομή δεν φαίνεται να
 * επαναλαμβάνεται. Το `start` (0–1) είναι πόσο μέσα στη διαδρομή ξεκινά το καθένα.
 */
const FLOATING = [
  { src: broccoli, size: 64, x: 53, y: 37, turn: 19, startX: 0.1, startY: 0.75 },
  { src: aubergine, size: 58, x: 43, y: 59, turn: 23, startX: 0.85, startY: 0.3 },
  { src: courgette, size: 70, x: 61, y: 47, turn: 29, startX: 0.55, startY: 0.9 },
  { src: pepper, size: 50, x: 47, y: 41, turn: 17, startX: 0.3, startY: 0.15 },
]

/** Λαχανικά που πλανιούνται αργά σε όλη την οθόνη, πίσω από το περιεχόμενο. */
export function FloatingVegetables() {
  return (
    <div aria-hidden="true" className="veg-float pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      {FLOATING.map((v) => (
        <div
          key={v.src}
          className="veg-float-x"
          style={{ '--veg-size': `${v.size}px`, ...motion(v.x, v.startX) } as CSSProperties}
        >
          <div className="veg-float-y" style={motion(v.y, v.startY)}>
            <img
              src={v.src}
              alt=""
              draggable={false}
              className="veg-float-turn h-full w-full object-contain"
              style={motion(v.turn, v.startX)}
            />
          </div>
        </div>
      ))}
    </div>
  )
}

/** Αρνητική καθυστέρηση: η κίνηση αρχίζει από τη μέση της διαδρομής, όχι από τη γωνία. */
function motion(seconds: number, start: number): CSSProperties {
  return { animationDuration: `${seconds}s`, animationDelay: `${-seconds * start}s` }
}
