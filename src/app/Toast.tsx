import { type PointerEvent, useEffect, useRef, useState } from 'react'
import { useApp } from '@/app/AppContext'
import { rubberBand, VelocityTracker } from '@/ui/motion'

const LEAVE_MS = 200

/** A short message at the bottom. It leaves the way it came, by itself or with a swipe down. */
export function Toast() {
  const { toast, clearToast } = useApp()
  const [leaving, setLeaving] = useState<number | null>(null)
  const [held, setHeld] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const grab = useRef<{ y: number; speed: VelocityTracker } | null>(null)
  const gone = toast !== null && leaving === toast.id

  useEffect(() => {
    if (!toast || held) return
    const timer = gone
      ? setTimeout(clearToast, LEAVE_MS)
      : setTimeout(() => setLeaving(toast.id), toast.undo ? 6000 : 2500)
    return () => clearTimeout(timer)
  }, [toast, gone, held, clearToast])

  const place = (y: number | null) => {
    if (box.current) box.current.style.translate = y === null ? '' : `0 ${y}px`
  }
  const onDown = (e: PointerEvent) => {
    if ((e.target as HTMLElement).closest('button')) return
    e.currentTarget.setPointerCapture(e.pointerId)
    grab.current = { y: e.clientY, speed: new VelocityTracker() }
    setHeld(true)
  }
  const onMove = (e: PointerEvent) => {
    if (!grab.current) return
    const by = e.clientY - grab.current.y
    grab.current.speed.add(e.clientY, e.timeStamp)
    place(by < 0 ? -rubberBand(-by, 60) : by)
  }
  const onUp = (e: PointerEvent) => {
    if (!grab.current) return
    const by = e.clientY - grab.current.y
    const thrown = by > 24 || grab.current.speed.speed(e.timeStamp) > 300
    if (toast && thrown) setLeaving(toast.id)
    place(thrown ? by + 40 : null)
    grab.current = null
    setHeld(false)
  }

  return (
    <div className="toasts" role="status">
      {toast && (
        <div
          ref={box}
          className="toast"
          key={toast.id}
          data-leaving={gone || undefined}
          data-held={held || undefined}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
        >
          {toast.text}
          {toast.undo && (
            <button
              type="button"
              onClick={() => {
                toast.undo?.()
                setLeaving(toast.id)
              }}
            >
              Undo
            </button>
          )}
        </div>
      )}
    </div>
  )
}
