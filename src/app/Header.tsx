import type { ReactNode } from 'react'
import { useApp } from '@/app/AppContext'
import { Icon } from '@/ui/Icon'

export function Header({ title, arabic, children }: { title: string; arabic?: string; children?: ReactNode }) {
  const { open } = useApp()
  return (
    <header className="top">
      <h1>
        {title}
        {arabic && (
          <span lang="ar" dir="rtl">
            {arabic}
          </span>
        )}
      </h1>
      {children}
      <button type="button" className="icon-button" aria-label="Settings" onClick={() => open({ name: 'settings' })}>
        <Icon name="settings" size={23} />
      </button>
    </header>
  )
}
