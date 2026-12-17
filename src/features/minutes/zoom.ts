/** Τα μαθηματικά της μεγέθυνσης με τα δάχτυλα. Σημεία σε px, με αρχή το κέντρο της οθόνης προβολής. */

export interface Point {
  x: number
  y: number
}
export interface Size {
  width: number
  height: number
}
/** Πόσο μεγάλη είναι η εικόνα και πόσο έχει μετακινηθεί από το κέντρο. */
export interface View extends Point {
  scale: number
}

export const FIT: View = { scale: 1, x: 0, y: 0 }
export const MAX_SCALE = 6

const between = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))

/** Κρατά την εικόνα μέσα στην οθόνη: δεν ξεφεύγει πέρα από τις άκρες της. */
export function clampView(view: View, image: Size, stage: Size): View {
  const scale = between(view.scale, 1, MAX_SCALE)
  const maxX = Math.max(0, (image.width * scale - stage.width) / 2)
  const maxY = Math.max(0, (image.height * scale - stage.height) / 2)
  return { scale, x: between(view.x, -maxX, maxX), y: between(view.y, -maxY, maxY) }
}

/** Αλλάζει μέγεθος ώστε το σημείο της εικόνας που ήταν στο `from` να βρεθεί στο `to`. */
export function zoomAt(view: View, wanted: number, from: Point, to: Point = from): View {
  const scale = between(wanted, 1, MAX_SCALE)
  const k = scale / view.scale
  return { scale, x: to.x - (from.x - view.x) * k, y: to.y - (from.y - view.y) * k }
}

export const middle = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
