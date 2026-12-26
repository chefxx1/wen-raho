/** Physics for anything a finger can move. The CSS in src/styles handles all other motion. */

const FRAME = 1000 / 60
/** Seconds the spring takes to get close to its target. Lower is snappier. */
const RESPONSE = 0.36

export const prefersReducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Positions of a spring for every frame until it rests. It never bounces by itself,
 * but a push past the target (velocity, in px per second) carries it a little further before it returns.
 */
export function spring(from: number, to: number, velocity = 0, response = RESPONSE): number[] {
  const speed = (2 * Math.PI) / response
  const offset = from - to
  const push = velocity + speed * offset
  const frames = [from]
  for (let i = 1; i < 120; i++) {
    const t = (i * FRAME) / 1000
    const position = (offset + push * t) * Math.exp(-speed * t)
    const moving = (push - speed * (offset + push * t)) * Math.exp(-speed * t)
    if (Math.abs(position) < 0.5 && Math.abs(moving) < 20) break
    frames.push(to + position)
  }
  frames.push(to)
  return frames
}

export const springTime = (frames: number[]) => (frames.length - 1) * FRAME

/** Follows the finger less and less past an edge, instead of stopping dead. */
export const rubberBand = (past: number, size: number) => (past * size * 0.55) / (size + 0.55 * Math.abs(past))

/** Where a flick would come to rest. */
export const project = (position: number, velocity: number) => position + velocity * 0.25

/** Speed of a finger in px per second, from its last tenth of a second. */
export class VelocityTracker {
  private points: { at: number; time: number }[] = []

  add(at: number, time: number) {
    this.points = [...this.points.filter((p) => time - p.time < 100), { at, time }]
  }

  /** `now` matters because a finger that stopped before lifting has no speed left. */
  speed(now: number): number {
    const recent = this.points.filter((p) => now - p.time < 100)
    const first = recent[0]
    const last = recent.at(-1)
    if (!first || !last || last.time === first.time) return 0
    return ((last.at - first.at) / (last.time - first.time)) * 1000
  }
}

/** The offset of an element on screen right now, even halfway through an animation. */
export function offsetOf(el: HTMLElement, axis: 'x' | 'y'): number {
  const matrix = new DOMMatrixReadOnly(getComputedStyle(el).transform)
  return axis === 'x' ? matrix.m41 : matrix.m42
}
