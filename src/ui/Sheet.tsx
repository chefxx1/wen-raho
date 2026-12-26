import { createContext, type ReactNode, useCallback, useContext, useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useBackLayer } from '@/ui/backLayers'
import { useSheetMotion } from '@/ui/useSheetMotion'

const CloseContext = createContext<() => void>(() => {})
export const useCloseSheet = () => useContext(CloseContext)

const openSheets: symbol[] = []

interface SheetProps {
  title: string
  onClosed: () => void
  children: ReactNode
  /** Stays at the bottom, above the keyboard. */
  footer?: ReactNode
  tall?: boolean
  /** "Cancel" means the sheet holds something unsaved. Any other label is for sheets that save as you go. */
  closeLabel?: string
}

/** iOS style bottom sheet. It asks before it throws away something that was typed. */
export function Sheet({ title, onClosed, children, footer, tall, closeLabel = 'Cancel' }: SheetProps) {
  const [closing, setClosing] = useState(false)
  const [asking, setAsking] = useState(false)
  const panel = useRef<HTMLDivElement>(null)
  const head = useRef<HTMLDivElement>(null)
  const body = useRef<HTMLDivElement>(null)
  const backdrop = useRef<HTMLButtonElement>(null)
  const typed = useRef(false)
  const closed = useRef(onClosed)
  closed.current = onClosed
  const titleId = useId()

  const { leave } = useSheetMotion({ panel, head, body, backdrop }, (velocity) => dismiss(velocity))

  const finished = useRef(false)
  const close = useCallback(
    (velocity = 0) => {
      if (finished.current) return
      finished.current = true
      setClosing(true)
      setTimeout(() => closed.current(), leave(velocity))
    },
    [leave],
  )
  /** Closes unless that would lose something. Returns whether it closed. */
  const dismiss = useCallback(
    (velocity = 0) => {
      if (typed.current) setAsking(true)
      else close(velocity)
      return !typed.current
    },
    [close],
  )
  const closeNow = useCallback(() => close(), [close])
  useBackLayer(!closing, dismiss)

  useEffect(() => {
    const me = Symbol()
    openSheets.push(me)
    const before = document.activeElement
    const auto = panel.current?.querySelector<HTMLElement>('[data-autofocus]')
    ;(auto ?? panel.current)?.focus({ preventScroll: true })
    document.documentElement.classList.add('locked')

    const onKey = (e: KeyboardEvent) => {
      if (openSheets.at(-1) !== me || !panel.current) return
      if (e.key === 'Escape') dismiss()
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
  }, [dismiss])

  return createPortal(
    <CloseContext value={closeNow}>
      <div className="sheet-layer" data-closing={closing || undefined}>
        <button
          ref={backdrop}
          type="button"
          className="sheet-backdrop"
          tabIndex={-1}
          aria-label="Close"
          onClick={() => dismiss()}
        />
        <div
          ref={panel}
          className="sheet"
          data-tall={tall || undefined}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          tabIndex={-1}
          onInput={() => {
            typed.current = closeLabel === 'Cancel'
          }}
        >
          <div ref={head} className="sheet-head">
            <span className="grabber" />
            <button type="button" className="text-button" onClick={closeNow}>
              {closeLabel}
            </button>
            <h2 id={titleId}>{title}</h2>
          </div>
          <div ref={body} className="sheet-body">
            {children}
          </div>
          {asking ? (
            <Discard onDiscard={closeNow} onKeep={() => setAsking(false)} />
          ) : (
            footer && <div className="sheet-foot">{footer}</div>
          )}
        </div>
      </div>
    </CloseContext>,
    document.body,
  )
}

function Discard({ onDiscard, onKeep }: { onDiscard: () => void; onKeep: () => void }) {
  const keep = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    keep.current?.focus()
  }, [])
  return (
    <div className="sheet-foot discard">
      <p role="alert">Close without saving?</p>
      <button ref={keep} type="button" className="secondary" onClick={onKeep}>
        Keep editing
      </button>
      <button type="button" className="primary" data-tone="red" onClick={onDiscard}>
        Discard
      </button>
    </div>
  )
}
