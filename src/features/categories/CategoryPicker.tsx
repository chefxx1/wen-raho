import { useState } from 'react'
import { useApp } from '@/app/AppContext'
import { categoryOf, pickable } from '@/domain/categories'
import type { Category } from '@/domain/types'
import { Icon } from '@/ui/Icon'

const SHOWN = 8

export function CategoryPicker({
  kind,
  value,
  onChange,
}: {
  kind: Category['kind']
  value: string
  onChange: (id: string) => void
}) {
  const { state, open } = useApp()
  const choices = pickable(state, kind)
  const current = value && !choices.some((c) => c.id === value) ? [categoryOf(state, value)] : []
  const all = [...current, ...choices]
  const [expanded, setExpanded] = useState(() => all.findIndex((c) => c.id === value) >= SHOWN - 1)
  const shown = expanded || all.length <= SHOWN ? all : all.slice(0, SHOWN - 1)
  return (
    <fieldset className="categories" aria-label={kind === 'expense' ? 'Category' : 'Type of income'}>
      {shown.map((c) => (
        <button key={c.id} type="button" aria-pressed={c.id === value} onClick={() => onChange(c.id)}>
          <span>
            <Icon name={c.icon} size={29} />
          </span>
          <small dir="auto">{c.name}</small>
        </button>
      ))}
      {shown.length < all.length ? (
        <button type="button" onClick={() => setExpanded(true)}>
          <span>
            <Icon name="dots" size={29} />
          </span>
          <small>More</small>
        </button>
      ) : (
        <button type="button" onClick={() => open({ name: 'category' })}>
          <span>
            <Icon name="plus" size={29} />
          </span>
          <small>New</small>
        </button>
      )}
    </fieldset>
  )
}
