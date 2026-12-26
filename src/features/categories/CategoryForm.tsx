import { useState } from 'react'
import { useApp } from '@/app/AppContext'
import { removeCategory } from '@/domain/actions'
import { allCategories } from '@/domain/categories'
import { newId } from '@/domain/id'
import type { Category } from '@/domain/types'
import { ErrorText, Row, Segmented } from '@/ui/fields'
import { CATEGORY_ICONS, Icon } from '@/ui/Icon'
import { SaveButton } from '@/ui/SaveButton'
import { Sheet, useCloseSheet } from '@/ui/Sheet'

export function CategoryForm({ id, onClosed }: { id?: string; onClosed: () => void }) {
  const { state, update, updateWithUndo, say } = useApp()
  const existing = state.customCategories.find((c) => c.id === id)
  const [name, setName] = useState(existing?.name ?? '')
  const [icon, setIcon] = useState(existing?.icon ?? 'dots')
  const [kind, setKind] = useState<Category['kind']>(existing?.kind ?? 'expense')
  const [error, setError] = useState('')
  const used = state.transactions.some((t) => (t.type === 'expense' || t.type === 'income') && t.category === id)

  const save = (close: () => void) => {
    const clean = name.trim()
    if (!clean) return setError('Enter a name.')
    if (
      allCategories(state).some(
        (c) => c.id !== id && !c.archived && c.kind === kind && c.name.toLowerCase() === clean.toLowerCase(),
      )
    )
      return setError('A category with this name exists already.')
    const next: Category = { id: existing?.id ?? newId(), name: clean, icon, kind }
    update((s) => ({
      ...s,
      customCategories: existing
        ? s.customCategories.map((c) => (c.id === id ? next : c))
        : [...s.customCategories, next],
    }))
    say(existing ? 'Category updated' : 'Category added')
    close()
  }
  return (
    <Sheet
      title={existing ? 'Edit category' : 'New category'}
      onClosed={onClosed}
      footer={<SaveButton onSave={save} label="Save category" />}
    >
      {!used && (
        <Segmented<Category['kind']>
          label="Used for"
          value={kind}
          options={[
            { value: 'expense', label: 'Expense' },
            { value: 'income', label: 'Income' },
          ]}
          onChange={setKind}
        />
      )}
      <div className="group">
        <Row label="Name">
          <input
            type="text"
            dir="auto"
            maxLength={40}
            value={name}
            onChange={(e) => setName(e.target.value)}
            data-autofocus
            autoComplete="off"
          />
        </Row>
      </div>
      <fieldset className="icons" aria-label="Icon">
        {CATEGORY_ICONS.map((n) => (
          <button key={n} type="button" aria-pressed={n === icon} aria-label={`Icon ${n}`} onClick={() => setIcon(n)}>
            <Icon name={n} size={26} />
          </button>
        ))}
      </fieldset>
      <ErrorText>{error}</ErrorText>
      {existing && (
        <RemoveButton
          label="Delete category"
          onClick={() => updateWithUndo('Category deleted', (s) => removeCategory(s, existing.id))}
        />
      )}
      {existing && used && <p className="hint">Transactions already using it keep its name.</p>}
    </Sheet>
  )
}

function RemoveButton({ onClick, label }: { onClick: () => void; label: string }) {
  const close = useCloseSheet()
  return (
    <button
      type="button"
      className="delete"
      onClick={() => {
        onClick()
        close()
      }}
    >
      {label}
    </button>
  )
}
