import { clampView, FIT, MAX_SCALE, zoomAt } from './zoom'

const stage = { width: 400, height: 600 }
const image = { width: 400, height: 500 }

describe('μεγέθυνση πρακτικών', () => {
  it('κρατά στη θέση του το σημείο ανάμεσα στα δάχτυλα', () => {
    const at = { x: 100, y: -50 }
    const v = zoomAt(FIT, 2, at)
    // Το σημείο (100, -50) της εικόνας, μεγεθυσμένο, φαίνεται ακόμα στο (100, -50).
    expect(v.x + at.x * v.scale).toBe(at.x)
    expect(v.y + at.y * v.scale).toBe(at.y)
  })

  it('ακολουθεί τα δάχτυλα όταν μετακινούνται μαζί', () => {
    expect(zoomAt({ scale: 2, x: 0, y: 0 }, 2, { x: 0, y: 0 }, { x: 30, y: 10 })).toEqual({
      scale: 2,
      x: 30,
      y: 10,
    })
  })

  it('δεν μικραίνει κάτω από την οθόνη ούτε μεγαλώνει χωρίς όριο', () => {
    expect(zoomAt(FIT, 0.3, { x: 0, y: 0 }).scale).toBe(1)
    expect(zoomAt(FIT, 50, { x: 0, y: 0 }).scale).toBe(MAX_SCALE)
  })

  it('δεν αφήνει την εικόνα να βγει από την οθόνη', () => {
    expect(clampView({ scale: 2, x: 999, y: -999 }, image, stage)).toEqual({ scale: 2, x: 200, y: -200 })
    expect(clampView({ scale: 1, x: 50, y: 50 }, image, stage)).toEqual(FIT)
  })
})
