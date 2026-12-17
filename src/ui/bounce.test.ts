import { step, type Body } from './bounce'

const start: Body = { x: 50, y: 50, vx: 30, vy: -20 }

describe('αναπήδηση', () => {
  it('αναπηδά στις άκρες και δεν κάνει ποτέ άλμα', () => {
    let b = start
    const seen = { left: false, right: false }
    for (let i = 0; i < 20000; i++) {
      const next = step(b, 1 / 60, 300, 700)
      expect(Math.hypot(next.x - b.x, next.y - b.y)).toBeLessThan(1)
      if (b.vx > 0 && next.vx < 0) seen.right = true
      if (b.vx < 0 && next.vx > 0) seen.left = true
      b = next
      expect(b.x).toBeGreaterThan(-1)
      expect(b.x).toBeLessThan(301)
      expect(b.y).toBeGreaterThan(-1)
      expect(b.y).toBeLessThan(701)
    }
    expect(seen).toEqual({ left: true, right: true })
  })

  it('μετά από μεγάλη παύση συνεχίζει από το ίδιο σημείο', () => {
    const next = step(start, 3600, 300, 700)
    expect(Math.hypot(next.x - start.x, next.y - start.y)).toBeLessThan(3)
  })

  it('όταν μικρύνει η οθόνη, γυρίζει μέσα σιγά σιγά', () => {
    const next = step({ ...start, x: 290 }, 1 / 60, 200, 700)
    expect(next.vx).toBeLessThan(0)
    expect(next.x).toBeGreaterThan(289)
  })
})
