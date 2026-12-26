import { describe, expect, it } from 'vitest'
import { project, rubberBand, spring, springTime, VelocityTracker } from '@/ui/motion'

describe('spring', () => {
  it('starts where it is and ends exactly on the target', () => {
    const frames = spring(600, 0)
    expect(frames[0]).toBe(600)
    expect(frames.at(-1)).toBe(0)
  })

  it('never passes the target without a push', () => {
    expect(Math.min(...spring(600, 0))).toBeGreaterThanOrEqual(0)
  })

  it('keeps the speed of the finger in its first frame', () => {
    const [first, second] = spring(100, 600, 1200)
    expect(second - first).toBeGreaterThan(15)
  })

  it('settles in under a second', () => {
    expect(springTime(spring(800, 0, 3000))).toBeLessThan(1000)
  })
})

describe('gestures', () => {
  it('resists more the further it is pulled past an edge', () => {
    expect(rubberBand(50, 600)).toBeLessThan(50)
    expect(rubberBand(200, 600)).toBeLessThan(4 * rubberBand(50, 600))
  })

  it('measures the speed at the end of a movement', () => {
    const tracker = new VelocityTracker()
    tracker.add(0, 0)
    tracker.add(5, 200)
    tracker.add(55, 250)
    expect(tracker.speed(250)).toBeCloseTo(1000)
  })

  it('has no speed left when the finger rests before lifting', () => {
    const tracker = new VelocityTracker()
    tracker.add(0, 0)
    tracker.add(80, 40)
    expect(tracker.speed(400)).toBe(0)
    expect(project(80, tracker.speed(400))).toBe(80)
  })
})
