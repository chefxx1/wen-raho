/** Fine engraved line work in the spirit of banknotes. The shapes are generated, not copied from any real note. */

const CENTER = { x: 292, y: 52 }

/** Circles turned around a centre. Where they cross, they draw the fine net found on banknotes. */
function guilloche(count: number, radius: number, distance: number): string {
  return Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2
    const x = CENTER.x + distance * Math.cos(angle) + radius
    const y = CENTER.y + distance * Math.sin(angle)
    const arc = (direction: 1 | -1) => `a${radius} ${radius} 0 1 0 ${direction * 2 * radius} 0`
    return `M${x.toFixed(1)} ${y.toFixed(1)}${arc(-1)}${arc(1)}`
  }).join('')
}

function wave(line: number): string {
  const points = Array.from({ length: 73 }, (_, i) => {
    const y = 4 + line * 6 + 7 * Math.sin(i * 0.34 + line * 0.35)
    return `${i * 5} ${y.toFixed(1)}`
  })
  return `M${points.join('L')}`
}

const ROSETTE = guilloche(36, 31, 33) + guilloche(24, 13, 11)
const WAVES = Array.from({ length: 17 }, (_, line) => wave(line)).join('')

export function NotePattern() {
  return (
    <svg className="note-pattern" viewBox="0 0 360 104" preserveAspectRatio="xMaxYMin slice" aria-hidden="true">
      <path d={WAVES} opacity="0.45" />
      <path d={ROSETTE} />
    </svg>
  )
}
