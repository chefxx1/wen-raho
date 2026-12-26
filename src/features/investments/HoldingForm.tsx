import { useState } from 'react'
import { useApp } from '@/app/AppContext'
import { KINDS } from '@/domain/portfolio'
import type { HoldingKind } from '@/domain/types'
import { HoldingEditor } from '@/features/investments/HoldingEditor'
import { Icon } from '@/ui/Icon'
import { Sheet } from '@/ui/Sheet'

export function HoldingForm({ id, onClosed }: { id?: string; onClosed: () => void }) {
  const { state } = useApp()
  const existing = state.holdings.find((h) => h.id === id)
  const [kind, setKind] = useState<HoldingKind | null>(existing?.kind ?? null)
  if (kind) return <HoldingEditor kind={kind} existing={existing} onClosed={onClosed} />
  return (
    <Sheet title="Add investment" onClosed={onClosed}>
      <div className="categories kinds">
        {(Object.keys(KINDS) as HoldingKind[]).map((k) => (
          <button key={k} type="button" data-kind={k} onClick={() => setKind(k)}>
            <span>
              <Icon name={KINDS[k].icon} size={34} />
            </span>
            <small>{KINDS[k].name}</small>
          </button>
        ))}
      </div>
    </Sheet>
  )
}
