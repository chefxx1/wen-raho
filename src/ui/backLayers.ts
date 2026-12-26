import { useEffect, useRef } from 'react'

/**
 * Lets the back button or back gesture close what is on top, instead of leaving the app.
 * Every open layer has one entry in the browser's history, and the two are kept equal.
 */

interface Layer {
  onBack: () => void
}

const layers: Layer[] = []
const depthOf = (state: unknown) => (state as { depth?: number } | null)?.depth ?? 0

let entries = 0
let moving = false
let started = false

function match() {
  if (moving) return
  try {
    while (entries < layers.length) history.pushState({ depth: ++entries }, '')
    if (entries > layers.length) {
      moving = true
      history.go(layers.length - entries)
    }
  } catch {
    // Some embedded pages may not use the history. Everything still closes with its own buttons.
  }
}

/** Waits a moment, so closing one layer and opening another in one step leaves the history alone. */
const matchSoon = () => setTimeout(match)

function start() {
  started = true
  entries = depthOf(history.state)
  history.scrollRestoration = 'manual'
  addEventListener('popstate', (e) => {
    entries = depthOf(e.state)
    if (moving) moving = false
    else for (const layer of layers.slice(entries).reverse()) layer.onBack()
    matchSoon()
  })
}

/** While `open`, going back calls `onBack` instead of leaving. A layer that stays open is asked again next time. */
export function useBackLayer(open: boolean, onBack: () => void) {
  const latest = useRef(onBack)
  latest.current = onBack
  useEffect(() => {
    if (!open) return
    if (!started) start()
    const layer = { onBack: () => latest.current() }
    layers.push(layer)
    matchSoon()
    return () => {
      layers.splice(layers.indexOf(layer), 1)
      matchSoon()
    }
  }, [open])
}
