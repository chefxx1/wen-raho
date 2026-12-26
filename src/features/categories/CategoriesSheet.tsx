import { useApp } from '@/app/AppContext'
import { allCategories, FEES_CATEGORY } from '@/domain/categories'
import type { Category } from '@/domain/types'
import { Icon } from '@/ui/Icon'
import { Sheet } from '@/ui/Sheet'

export function CategoriesSheet({ onClosed }: { onClosed: () => void }) {
  const { state, open } = useApp()
  const list = (kind: Category['kind']) =>
    allCategories(state).filter((c) => c.kind === kind && !c.archived && c.id !== FEES_CATEGORY)
  const custom = new Set(state.customCategories.map((c) => c.id))
  return (
    <Sheet title="Categories" closeLabel="Done" tall onClosed={onClosed}>
      <button type="button" className="secondary" onClick={() => open({ name: 'category' })}>
        New category
      </button>
      {(['expense', 'income'] as const).map((kind) => (
        <section key={kind}>
          <h3>{kind === 'expense' ? 'Expenses' : 'Income'}</h3>
          <ul className="plain">
            {list(kind)
              .sort((a, b) => Number(custom.has(b.id)) - Number(custom.has(a.id)))
              .map((c) => (
                <li key={c.id}>
                  {custom.has(c.id) ? (
                    <button type="button" className="cat" onClick={() => open({ name: 'category', id: c.id })}>
                      <Icon name={c.icon} size={24} />
                      <span dir="auto">{c.name}</span>
                      <small>Edit</small>
                    </button>
                  ) : (
                    <div className="cat">
                      <Icon name={c.icon} size={24} />
                      <span>{c.name}</span>
                    </div>
                  )}
                </li>
              ))}
          </ul>
        </section>
      ))}
    </Sheet>
  )
}
