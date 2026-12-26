import { useId } from 'react'
import { ICON_SHAPES } from '@/ui/iconShapes'

/** Offered when creating a category. */
export const CATEGORY_ICONS = [
  'dots',
  'basket',
  'fork',
  'coffee',
  'car',
  'bus',
  'fuel',
  'home',
  'bolt',
  'wifi',
  'phone',
  'school',
  'bag',
  'shirt',
  'health',
  'gym',
  'film',
  'gift',
  'plane',
  'scissors',
  'baby',
  'paw',
  'book',
  'wrench',
  'briefcase',
  'laptop',
  'store',
  'wallet',
]

interface IconProps {
  name: string
  size?: number
  /** Half dollar green, half lira rose. */
  split?: boolean
}

/** A solid icon in the colour of the text around it. Its movement when pressed is in iconMotion.ts. */
export function Icon({ name, size = 20, split }: IconProps) {
  const id = useId()
  return (
    <svg
      className="icon"
      data-icon={name}
      width={size}
      height={size}
      viewBox="0 0 256 256"
      fill={split ? `url(#${id})` : 'currentColor'}
      aria-hidden="true"
    >
      {split && (
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0.5" className="split-usd" />
          <stop offset="0.5" className="split-lbp" />
        </linearGradient>
      )}
      <path d={ICON_SHAPES[name] ?? ICON_SHAPES.dots} />
    </svg>
  )
}
