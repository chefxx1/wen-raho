import { useApp } from '@/app/AppContext'
import { removeTransaction } from '@/domain/actions'
import type { Transaction } from '@/domain/types'
import { useCloseSheet } from '@/ui/Sheet'

export function DeleteButton({ tx, label = 'Delete' }: { tx: Transaction; label?: string }) {
  const { updateWithUndo } = useApp()
  const close = useCloseSheet()
  return (
    <button
      type="button"
      className="delete"
      onClick={() => {
        updateWithUndo('Deleted', (s) => removeTransaction(s, tx.id))
        close()
      }}
    >
      {label}
    </button>
  )
}
