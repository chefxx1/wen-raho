import { type RefObject, useCallback, useEffect, useLayoutEffect, useRef } from 'react'
import { offsetOf, prefersReducedMotion, project, rubberBand, spring, springTime, VelocityTracker } from '@/ui/motion'

const LEAVE_RESPONSE = 0.28
const FADE_MS = 160

/** Set for a moment when one sheet takes the place of another, which then stays where it is. */
let replacing = false

interface SheetParts {
  panel: RefObject<HTMLDivElement | null>
  head: RefObject<HTMLDivElement | null>
  body: RefObject<HTMLDivElement | null>
  backdrop: RefObject<HTMLButtonElement | null>
}

/**
 * Moves a bottom sheet with a spring, so it can be caught and thrown at any moment.
 * It follows the finger from its header, and from its content once that is scrolled to the top.
 * `onPulledDown` returns whether the sheet may close. If not, it springs back.
 */
export function useSheetMotion(
  { panel, head, body, backdrop }: SheetParts,
  onPulledDown: (velocity: number) => boolean,
) {
  const running = useRef<Animation[]>([])
  const leaving = useRef(false)
  const pulledDown = useRef(onPulledDown)
  pulledDown.current = onPulledDown

  /** How far down the sheet has to go to be off the screen. */
  const travel = useCallback(() => (panel.current ? innerHeight - panel.current.offsetTop : 0), [panel])

  const place = useCallback(
    (y: number) => {
      if (panel.current) panel.current.style.transform = y ? `translateY(${y}px)` : ''
      if (backdrop.current) backdrop.current.style.opacity = String(1 - Math.max(0, y) / travel())
    },
    [panel, backdrop, travel],
  )

  /** Freezes the sheet where it is on screen. */
  const hold = useCallback(() => {
    const y = panel.current ? offsetOf(panel.current, 'y') : 0
    for (const animation of running.current) animation.cancel()
    running.current = []
    place(y)
    return y
  }, [panel, place])

  /** Returns how long it takes, in ms. */
  const move = useCallback(
    (from: number, to: number, velocity = 0, response?: number): number => {
      if (!panel.current || !backdrop.current) return 0
      const size = travel()
      place(to)
      if (prefersReducedMotion()) {
        const opens = to === 0
        if (!opens) place(from)
        else if (from < size) return 0
        const fade = opens ? [0, 1] : [1, 0]
        const timing = { duration: FADE_MS, fill: 'forwards' } as const
        running.current = [panel.current, backdrop.current].map((el) => el.animate({ opacity: fade }, timing))
        return FADE_MS
      }
      const frames = spring(from, to, velocity, response)
      const duration = springTime(frames)
      running.current = [
        panel.current.animate({ transform: frames.map((y) => `translateY(${y}px)`) }, { duration }),
        backdrop.current.animate({ opacity: frames.map((y) => 1 - Math.max(0, y) / size) }, { duration }),
      ]
      return duration
    },
    [panel, backdrop, place, travel],
  )

  useLayoutEffect(() => {
    if (!replacing) move(travel(), 0)
    return () => {
      if (leaving.current) return
      replacing = true
      setTimeout(() => {
        replacing = false
      })
    }
  }, [move, travel])

  /** Slides the sheet away and returns how long that takes, in ms. */
  const leave = useCallback(
    (velocity = 0) => {
      leaving.current = true
      return move(hold(), travel(), velocity, LEAVE_RESPONSE)
    },
    [move, hold, travel],
  )

  useEffect(() => {
    const sheet = panel.current
    if (!sheet) return
    let grab: { x: number; y: number; from: number; dragging: boolean; fromHead: boolean } | null = null
    let speed = new VelocityTracker()

    const start = (x: number, y: number, target: EventTarget | null) => {
      if (leaving.current) return
      grab = { x, y, from: 0, dragging: false, fromHead: Boolean(head.current?.contains(target as Node)) }
      speed = new VelocityTracker()
      speed.add(y, performance.now())
    }
    /** True while the sheet is being dragged. */
    const follow = (x: number, y: number): boolean => {
      if (!grab) return false
      if (!grab.dragging) {
        const down = y - grab.y
        if (Math.max(Math.abs(down), Math.abs(x - grab.x)) < 4) return false
        const pulls = grab.fromHead || (down > 0 && (body.current?.scrollTop ?? 0) <= 0)
        if (!pulls || Math.abs(x - grab.x) > Math.abs(down)) {
          grab = null
          return false
        }
        grab = { ...grab, y, from: hold(), dragging: true }
      }
      speed.add(y, performance.now())
      const to = grab.from + y - grab.y
      place(to < 0 ? -rubberBand(-to, travel()) : to)
      return true
    }
    const release = () => {
      const dragged = grab?.dragging
      grab = null
      if (!dragged) return
      const y = hold()
      const velocity = speed.speed(performance.now())
      const thrown = project(y, velocity) > travel() * 0.4
      if (!thrown || !pulledDown.current(velocity)) move(y, 0, velocity)
    }

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 1) start(e.touches[0].clientX, e.touches[0].clientY, e.target)
    }
    const onTouchMove = (e: TouchEvent) => {
      if (follow(e.touches[0].clientX, e.touches[0].clientY) && e.cancelable) e.preventDefault()
    }
    const onMouseDown = (e: MouseEvent) => {
      if (e.button || !head.current?.contains(e.target as Node) || (e.target as HTMLElement).closest('button')) return
      start(e.clientX, e.clientY, e.target)
      e.preventDefault()
    }
    const onMouseMove = (e: MouseEvent) => follow(e.clientX, e.clientY)

    sheet.addEventListener('touchstart', onTouchStart, { passive: true })
    // Not passive, because pulling the sheet down has to stop the content from scrolling.
    sheet.addEventListener('touchmove', onTouchMove, { passive: false })
    sheet.addEventListener('touchend', release)
    sheet.addEventListener('touchcancel', release)
    sheet.addEventListener('mousedown', onMouseDown)
    addEventListener('mousemove', onMouseMove)
    addEventListener('mouseup', release)
    return () => {
      sheet.removeEventListener('touchstart', onTouchStart)
      sheet.removeEventListener('touchmove', onTouchMove)
      sheet.removeEventListener('touchend', release)
      sheet.removeEventListener('touchcancel', release)
      sheet.removeEventListener('mousedown', onMouseDown)
      removeEventListener('mousemove', onMouseMove)
      removeEventListener('mouseup', release)
    }
  }, [panel, head, body, hold, move, place, travel])

  return { leave }
}
