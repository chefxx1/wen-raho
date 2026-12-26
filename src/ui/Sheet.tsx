import {
  createContext,
  type PointerEvent,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react'
import { createPortal } from 'react-dom'

const CloseContext = createContext<() => void>(() => {})
export const useCloseSheet = () => useContext(CloseContext)

const EXIT_MS = 260
const openSheets: symbol[] = []

interface SheetProps {
  title: string
  onClosed: () => void
  children: ReactNode
  /** Stays at the bottom, above the keyboard. */
  footer?: ReactNode
  tall?: boolean
  closeLabel?: string
}

/** iOS style bottom sheet. Once something is typed, only the close button dismisses it. */
export function Sheet({ title, onClosed, children, footer, tall, closeLabel = 'Cancel' }: SheetProps) {
  const [closing, setClosing] = useState(false)
  const [drag, setDrag] = useState(0)
  const panel = useRef<HTMLDivElement>(null)
  const dirty = useRef(false)
  const start = useRef<number | null>(null)
  const titleId = useId()

  const close = useCallback(() => setClosing(true), [])
  const closed = useRef(onClosed)
  closed.current = onClosed
  useEffect(() => {
    if (!closing) return
    const timer = setTimeout(() => closed.current(), EXIT_MS)
    return () => clearTimeout(timer)
  }, [closing])

  useEffect(() => {
    const me = Symbol()
    openSheets.push(me)
    const before = document.activeElement
    const auto = panel.current?.querySelector<HTMLElement>('[data-autofocus]')
    ;(auto ?? panel.current)?.focus({ preventScroll: true })
    document.documentElement.classList.add('locked')

    const onKey = (e: KeyboardEvent) => {
      if (openSheets.at(-1) !== me || !panel.current) return
      if (e.key === 'Escape') close()
      if (e.key !== 'Tab') return
      const stops = [...panel.current.querySelectorAll<HTMLElement>('button, input, select, textarea, a[href]')].filter(
        (el) => !el.hasAttribute('disabled') && el.offsetParent !== null,
      )
      if (!stops.length) return
      const edge = e.shiftKey ? stops[0] : stops[stops.length - 1]
      if (document.activeElement === edge || !panel.current.contains(document.activeElement)) {
        e.preventDefault()
        ;(e.shiftKey ? stops[stops.length - 1] : stops[0]).focus()
      }
    }
    addEventListener('keydown', onKey)

    // Keeps the save button above the iPhone keyboard.
    const view = window.visualViewport
    const fit = () => {
      if (!view) return
      const covered = Math.max(0, innerHeight - view.height - view.offsetTop)
      panel.current?.style.setProperty('--keyboard', `${covered}px`)
    }
    fit()
    view?.addEventListener('resize', fit)
    view?.addEventListener('scroll', fit)
    return () => {
      openSheets.splice(openSheets.indexOf(me), 1)
      if (!openSheets.length) document.documentElement.classList.remove('locked')
      removeEventListener('keydown', onKey)
      view?.removeEventListener('resize', fit)
      view?.removeEventListener('scroll', fit)
      if (before instanceof HTMLElement) before.focus({ preventScroll: true })
    }
  }, [close])

  const onDown = (e: PointerEvent) => {
    if ((e.target as HTMLElement).closest('button')) return
    start.current = e.clientY
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const onMove = (e: PointerEvent) => {
    if (start.current === null) return
    const by = Math.max(0, e.clientY - start.current)
    setDrag(dirty.current ? Math.min(by / 6, 24) : by)
  }
  const onUp = () => {
    if (start.current === null) return
    start.current = null
    if (drag > 110 && !dirty.current) close()
    else setDrag(0)
  }

  return createPortal(
    <CloseContext value={close}>
      <div className="sheet-layer" data-closing={closing || undefined}>
        <button
          type="button"
          className="sheet-backdrop"
          tabIndex={-1}
          aria-label="Close"
          onClick={() => !dirty.current && close()}
        />
        <div
          ref={panel}
          className="sheet"
          data-tall={tall || undefined}
          data-dragging={start.current !== null || undefined}
          style={drag && !closing ? { transform: `translateY(${drag}px)` } : undefined}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          tabIndex={-1}
          onInput={() => (dirty.current = true)}
        >
          <div
            className="sheet-head"
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
          >
            <span className="grabber" />
            <button type="button" className="text-button" onClick={close}>
              {closeLabel}
            </button>
            <h2 id={titleId}>{title}</h2>
          </div>
          <div className="sheet-body">{children}</div>
          {footer && <div className="sheet-foot">{footer}</div>}
        </div>
      </div>
    </CloseContext>,
    document.body,
  )
}
