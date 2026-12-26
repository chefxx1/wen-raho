import { useRef } from 'react'
import { useCloseSheet } from '@/ui/Sheet'

/** Works once per opened sheet, so a double tap cannot save the same thing twice. */
export function SaveButton({
  onSave,
  label,
  tone,
}: {
  onSave: (close: () => void) => void
  label: string
  tone?: 'red'
}) {
  const close = useCloseSheet()
  const done = useRef(false)
  const closeOnce = () => {
    done.current = true
    close()
  }
  return (
    <button type="button" className="primary" data-tone={tone} onClick={() => !done.current && onSave(closeOnce)}>
      {label}
    </button>
  )
}
