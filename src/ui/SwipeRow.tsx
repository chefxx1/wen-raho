import { type PointerEvent, type ReactNode, useRef, useState } from 'react'
import { Icon } from '@/ui/Icon'
import { offsetOf, prefersReducedMotion, project, rubberBand, spring, springTime, VelocityTracker } from '@/ui/motion'

const COLLAPSE_MS = 200

interface Grab {
  x: number
  from: number
  width: number
  dragging: boolean
  speed: VelocityTracker
}

/** A list row that is deleted with a swipe to the left. The same has to be possible with a tap somewhere. */
export function SwipeRow({ onDelete, children }: { onDelete: () => void; children: ReactNode }) {
  const row = useRef<HTMLLIElement>(null)
  const top = useRef<HTMLDivElement>(null)
  const grab = useRef<Grab | null>(null)
  const swiped = useRef(false)
  const [open, setOpen] = useState(false)
  /** Letting go now would delete the row. */
  const [armed, setArmed] = useState(false)

  const willDelete = (x: number, g: Grab, now: number) => project(x, g.speed.speed(now)) < -g.width / 2

  const place = (x: number) => {
    if (top.current) top.current.style.transform = x ? `translateX(${x}px)` : ''
  }
  const glide = (from: number, to: number, velocity: number) => {
    place(to)
    if (!top.current || prefersReducedMotion()) return Promise.resolve()
    const frames = spring(from, to, velocity)
    return top.current
      .animate({ transform: frames.map((x) => `translateX(${x}px)`) }, { duration: springTime(frames) })
      .finished.then(
        () => {},
        () => {},
      )
  }

  const onDown = (e: PointerEvent) => {
    swiped.current = false
    if (e.pointerType === 'mouse' || !e.isPrimary || !top.current) return
    const speed = new VelocityTracker()
    speed.add(e.clientX, e.timeStamp)
    grab.current = { x: e.clientX, from: 0, width: top.current.offsetWidth, dragging: false, speed }
  }
  const onMove = (e: PointerEvent) => {
    const g = grab.current
    if (!g || !top.current) return
    if (!g.dragging) {
      if (g.x - e.clientX < 8) return
      g.dragging = true
      g.x = e.clientX
      g.from = offsetOf(top.current, 'x')
      for (const animation of top.current.getAnimations()) animation.cancel()
      e.currentTarget.setPointerCapture(e.pointerId)
      swiped.current = true
      setOpen(true)
    }
    g.speed.add(e.clientX, e.timeStamp)
    const x = g.from + e.clientX - g.x
    place(x > 0 ? rubberBand(x, g.width) : x)
    const now = x < -g.width / 2
    if (now !== armed) {
      setArmed(now)
      navigator.vibrate?.(8)
    }
  }
  const onUp = async (e: PointerEvent) => {
    const g = grab.current
    grab.current = null
    if (!g?.dragging || !top.current) return
    const x = offsetOf(top.current, 'x')
    const velocity = g.speed.speed(e.timeStamp)
    if (e.type === 'pointerup' && willDelete(x, g, e.timeStamp)) {
      await glide(x, -g.width, velocity)
      await collapse(row.current)
      onDelete()
      return
    }
    setArmed(false)
    await glide(x, 0, velocity)
    if (!grab.current) setOpen(false)
  }

  return (
    <li ref={row} className="swipe" data-open={open || undefined}>
      {open && (
        <span className="swipe-under" data-armed={armed || undefined} aria-hidden="true">
          <Icon name="trash" />
          Delete
        </span>
      )}
      <div
        ref={top}
        className="swipe-top"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onClickCapture={(e) => swiped.current && e.stopPropagation()}
      >
        {children}
      </div>
    </li>
  )
}

/** Closes the gap, so the rows below move up instead of jumping. */
async function collapse(row: HTMLElement | null) {
  if (!row || prefersReducedMotion()) return
  const timing = { duration: COLLAPSE_MS, easing: 'cubic-bezier(0.23, 1, 0.32, 1)', fill: 'forwards' } as const
  await row.animate({ height: [`${row.offsetHeight}px`, '0px'] }, timing).finished.catch(() => {})
}
