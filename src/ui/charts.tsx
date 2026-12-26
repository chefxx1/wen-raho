import { type KeyboardEvent, type PointerEvent, type ReactNode, useEffect, useRef, useState } from 'react'

/** Reads a position along the plot, so narrow bars are still easy to hit. */
function useCursor(count: number) {
  const [index, setIndex] = useState<number | null>(null)
  const point = (e: PointerEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    setIndex(Math.min(count - 1, Math.max(0, Math.floor(((e.clientX - box.left) / box.width) * count))))
  }
  const key = (e: KeyboardEvent) => {
    const by = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!by) return
    e.preventDefault()
    setIndex((i) => Math.min(count - 1, Math.max(0, (i ?? (by > 0 ? -1 : count)) + by)))
  }
  return {
    index: index !== null && index < count ? index : null,
    handlers: {
      onPointerDown: point,
      onPointerMove: point,
      onPointerLeave: (e: PointerEvent) => e.pointerType === 'mouse' && setIndex(null),
      onBlur: () => setIndex(null),
      onKeyDown: key,
      tabIndex: 0,
    },
  }
}

export interface Series {
  name: string
  tone: 'ink' | 'soft' | 'usd' | 'lbp'
  values: number[]
}

export function BarChart({
  label,
  labels,
  ticks,
  series,
  format,
  axis,
  rest,
  stacked,
}: {
  label: string
  labels: string[]
  /** Axis text per position. Empty strings leave a gap. */
  ticks: string[]
  series: Series[]
  format: (value: number) => string
  axis: (value: number) => string
  /** Shown while nothing is selected. */
  rest: ReactNode
  /** Piles the series up instead of placing them side by side. */
  stacked?: boolean
}) {
  const heights = labels.map((_, i) => {
    const values = series.map((s) => s.values[i])
    return stacked ? values.reduce((sum, value) => sum + value, 0) : Math.max(...values)
  })
  const max = Math.max(...heights, 0)
  const { index, handlers } = useCursor(labels.length)
  return (
    <figure className="chart">
      <figcaption aria-live="polite">
        {index === null ? (
          rest
        ) : (
          <>
            <b>{labels[index]}</b>
            {stacked && <span>{format(heights[index])}</span>}
            {series.map((s) => (
              <span key={s.name}>
                {series.length > 1 && `${s.name} `}
                {format(s.values[index])}
              </span>
            ))}
          </>
        )}
      </figcaption>
      {max > 0 && <span className="chart-max">{axis(max)}</span>}
      <div
        className="bars"
        data-stacked={stacked || undefined}
        {...handlers}
        role="img"
        aria-label={`${label}. Use the arrow keys to read values.`}
      >
        {labels.map((name, i) => (
          <div key={name} className="bar-slot" data-dim={(index !== null && index !== i) || undefined}>
            {series.map((s) => (
              <i
                key={s.name}
                data-tone={s.tone}
                style={{ height: max ? `${(s.values[i] / max) * 100}%` : 0 }}
                data-empty={!s.values[i] || undefined}
              />
            ))}
          </div>
        ))}
      </div>
      <div className="ticks" aria-hidden>
        {labels.map((name, i) => (
          <span key={name}>{ticks[i]}</span>
        ))}
      </div>
      {series.length > 1 && (
        <div className="legend">
          {series.map((s) => (
            <span key={s.name}>
              <i data-tone={s.tone} />
              {s.name}
            </span>
          ))}
        </div>
      )}
    </figure>
  )
}

export interface LinePoint {
  label: string
  value: number
  base: number | null
}

export function LineChart({
  label,
  points,
  format,
  rest,
}: {
  label: string
  points: LinePoint[]
  format: (value: number) => string
  rest: ReactNode
}) {
  const box = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(340)
  useEffect(() => {
    if (!box.current) return
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(box.current)
    return () => observer.disconnect()
  }, [])
  const { index, handlers } = useCursor(points.length)
  const height = 150
  const all = points.flatMap((p) => (p.base === null ? [p.value] : [p.value, p.base]))
  const low = Math.min(...all)
  const high = Math.max(...all)
  const span = high - low || high || 1
  const x = (i: number) => 5 + (i / (points.length - 1)) * (width - 10)
  const y = (v: number) => height - 10 - ((v - low) / span) * (height - 20)
  const path = (read: (p: LinePoint) => number | null) => {
    let pen = false
    return points
      .map((p, i) => {
        const v = read(p)
        if (v === null) {
          pen = false
          return ''
        }
        const step = `${pen ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`
        pen = true
        return step
      })
      .join('')
  }
  const at = index === null ? points.length - 1 : index
  return (
    <figure className="chart">
      <figcaption aria-live="polite">
        {index === null ? (
          rest
        ) : (
          <>
            <b>{points[index].label}</b>
            <span>{format(points[index].value)}</span>
            {points[index].base !== null && <span>Invested {format(points[index].base)}</span>}
          </>
        )}
      </figcaption>
      <div
        className="line"
        ref={box}
        {...handlers}
        role="img"
        aria-label={`${label}. Use the arrow keys to read values.`}
      >
        <svg width={width} height={height} aria-hidden="true">
          <path d={path((p) => p.base)} className="line-base" />
          <path d={path((p) => p.value)} className="line-value" />
          {index !== null && <line x1={x(at)} x2={x(at)} y1={0} y2={height} className="line-cursor" />}
          <circle cx={x(at)} cy={y(points[at].value)} r={4} className="line-dot" />
        </svg>
      </div>
      <div className="ticks ends" aria-hidden>
        <span>{points[0].label}</span>
        <span>{points.at(-1)?.label}</span>
      </div>
      <div className="legend">
        <span>
          <i data-tone="gold" />
          Value
        </span>
        <span>
          <i data-tone="soft" />
          Invested
        </span>
      </div>
    </figure>
  )
}
