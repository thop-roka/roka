/** Κίνηση σε ευθεία που αναπηδά στα όρια της οθόνης (για τα λαχανικά που πλανιούνται). */
export interface Body {
  x: number
  y: number
  /** Ταχύτητα σε px ανά δευτερόλεπτο. */
  vx: number
  vy: number
}

/** Το μεγαλύτερο βήμα. Μετά από παύση (π.χ. άλλη καρτέλα) συνεχίζουν από εκεί που ήταν, χωρίς άλμα. */
const MAX_STEP = 0.05

/**
 * Ένα βήμα. Έξω από τα όρια αλλάζει μόνο η κατεύθυνση, ποτέ η θέση: όταν μικρύνει η οθόνη,
 * το λαχανικό γυρίζει μέσα κινούμενο.
 */
export function step(body: Body, seconds: number, maxX: number, maxY: number): Body {
  const dt = Math.min(seconds, MAX_STEP)
  const vx = turn(body.x, body.vx, maxX)
  const vy = turn(body.y, body.vy, maxY)
  return { x: body.x + vx * dt, y: body.y + vy * dt, vx, vy }
}

function turn(position: number, velocity: number, max: number): number {
  if (position <= 0) return Math.abs(velocity)
  if (position >= max) return -Math.abs(velocity)
  return velocity
}
