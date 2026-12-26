import { prefersReducedMotion } from '@/ui/motion'

/** A short movement that suits what the icon shows. Each one ends where it began. */
type Moves = Record<string, { transform: string[]; origin?: string; ms?: number }>

const POP = { transform: ['scale(1)', 'scale(0.78)', 'scale(1.18)', 'scale(1)'] }
const HOP = {
  transform: ['none', 'translateY(8%) scale(1.1, 0.85)', 'translateY(-22%) scale(0.95, 1.08)', 'none'],
  origin: '50% 100%',
}
const SWING = {
  transform: ['rotate(0)', 'rotate(-16deg)', 'rotate(12deg)', 'rotate(-6deg)', 'rotate(0)'],
  origin: '50% 0%',
}
const DRIVE = { transform: ['none', 'translateX(-14%) skewX(6deg)', 'translateX(20%) skewX(-8deg)', 'none'] }
const SHAKE = { transform: ['rotate(0)', 'rotate(-14deg)', 'rotate(12deg)', 'rotate(-8deg)', 'rotate(0)'] }
const TILT = { transform: ['rotate(0)', 'rotate(-20deg)', 'rotate(5deg)', 'rotate(0)'], origin: '80% 80%' }
const TURN = { transform: ['rotate(0)', 'rotate(360deg)'], ms: 620 }

const MOVES: Moves = {
  wallet: TILT,
  clock: TURN,
  refresh: TURN,
  settings: { transform: ['rotate(0)', 'rotate(90deg)'] },
  plus: { transform: ['rotate(0)', 'rotate(180deg)'] },
  swap: { transform: ['rotate(0)', 'rotate(180deg)'] },
  bars: { transform: ['scaleY(1)', 'scaleY(0.45)', 'scaleY(1.12)', 'scaleY(1)'], origin: '50% 85%' },
  invest: HOP,
  sliders: SHAKE,
  basket: SWING,
  bag: SWING,
  shirt: SWING,
  briefcase: SWING,
  income: HOP,
  budget: HOP,
  receipt: HOP,
  gift: HOP,
  box: HOP,
  baby: HOP,
  paw: HOP,
  bus: DRIVE,
  car: DRIVE,
  plane: { transform: ['none', 'translate(-12%, 12%)', 'translate(26%, -26%)', 'none'] },
  coffee: TILT,
  fork: SHAKE,
  scissors: SHAKE,
  wrench: SHAKE,
  call: SHAKE,
  phone: SHAKE,
  trash: SHAKE,
  plug: SHAKE,
  film: TILT,
  gem: TILT,
  coin: { transform: ['rotateY(0)', 'rotateY(360deg)'], ms: 620 },
  health: { transform: ['scale(1)', 'scale(1.2)', 'scale(1)', 'scale(1.2)', 'scale(1)'] },
  gym: { transform: ['none', 'translateY(10%)', 'translateY(-20%)', 'none'] },
}

function play(icon: SVGElement) {
  const { transform, origin = '50% 50%', ms = 480 } = MOVES[icon.dataset.icon ?? ''] ?? POP
  for (const animation of icon.getAnimations()) if (animation.id === 'press') animation.cancel()
  icon.animate(
    { transform, transformOrigin: transform.map(() => origin) },
    { id: 'press', duration: ms, easing: transform.length > 2 ? 'ease-out' : 'cubic-bezier(0.23, 1, 0.32, 1)' },
  )
}

/** Moves the icon of any control that is pressed, wherever it is in the app. Keyboard presses stay still. */
export function moveIconsWhenPressed(): () => void {
  const onClick = (e: MouseEvent) => {
    if (e.detail === 0 || prefersReducedMotion()) return
    const icon = (e.target as Element).closest('button')?.querySelector<SVGElement>('.icon')
    if (icon) play(icon)
  }
  addEventListener('click', onClick)
  return () => removeEventListener('click', onClick)
}
