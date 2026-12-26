/**
 * Writes src/ui/iconShapes.ts from Phosphor Icons (MIT, https://phosphoricons.com).
 * To add or change an icon: edit the list, then run
 *   npm install --no-save @phosphor-icons/core && node scripts/icons.mjs
 *
 * Shapes are filled. Arrows, signs and waves have nothing to fill, so they use the bold weight.
 */
import { readFileSync, writeFileSync } from 'node:fs'

/** Name in the app, then the name in Phosphor. Categories are saved with the first one, so never rename it. */
const FILL = {
  basket: 'basket',
  fork: 'fork-knife',
  coffee: 'coffee',
  bus: 'bus',
  fuel: 'gas-pump',
  plug: 'plug-charging',
  bolt: 'lightning',
  phone: 'device-mobile',
  water: 'drop',
  home: 'house',
  school: 'graduation-cap',
  bag: 'tote',
  health: 'heartbeat',
  gym: 'barbell',
  film: 'film-slate',
  gift: 'gift',
  plane: 'airplane-tilt',
  percent: 'percent',
  dots: 'dots-three-circle',
  briefcase: 'briefcase',
  wallet: 'wallet',
  laptop: 'laptop',
  store: 'storefront',
  invest: 'chart-line-up',
  gem: 'sketch-logo',
  chart: 'chart-line',
  layers: 'stack',
  coin: 'currency-circle-dollar',
  building: 'buildings',
  box: 'package',
  car: 'car',
  shirt: 't-shirt',
  scissors: 'scissors',
  baby: 'baby',
  paw: 'paw-print',
  book: 'book-open',
  wrench: 'wrench',
  call: 'phone',
  settings: 'gear',
  clock: 'clock',
  bars: 'chart-bar',
  receipt: 'receipt',
  trash: 'trash',
  income: 'hand-coins',
  budget: 'piggy-bank',
}
const BOLD = {
  sliders: 'sliders-horizontal',
  wifi: 'wifi-high',
  swap: 'arrows-left-right',
  search: 'magnifying-glass',
  plus: 'plus',
  close: 'x',
  left: 'caret-left',
  right: 'caret-right',
  refresh: 'arrows-clockwise',
}

const shapes = [
  ...Object.entries(FILL).map(([name, source]) => [name, source, 'fill']),
  ...Object.entries(BOLD).map(([name, source]) => [name, source, 'bold']),
].map(([name, source, weight]) => {
  const svg = readFileSync(`node_modules/@phosphor-icons/core/assets/${weight}/${source}-${weight}.svg`, 'utf8')
  const paths = [...svg.matchAll(/ d="([^"]+)"/g)].map((match) => match[1])
  if (!paths.length || /<(circle|rect|line|poly)/.test(svg)) throw new Error(`Unexpected drawing: ${source}`)
  return `  ${name}:\n    '${paths.join('')}',`
})

writeFileSync(
  'src/ui/iconShapes.ts',
  `// Written by scripts/icons.mjs. Shapes from Phosphor Icons, Copyright (c) 2023 Phosphor Icons, MIT License.

/** One path for each icon, on a square of 256. */
export const ICON_SHAPES: Record<string, string> = {
${shapes.join('\n')}
}
`,
)
