import { useEffect } from 'react'
import type { Settings } from '@/domain/types'

export function useTheme(theme: Settings['theme']) {
  useEffect(() => {
    const dark = matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      const look = theme === 'auto' ? (dark.matches ? 'dark' : 'light') : theme
      document.documentElement.dataset.look = look
      document
        .querySelector('meta[name="theme-color"]')
        ?.setAttribute('content', look === 'dark' ? '#000000' : '#ffffff')
    }
    apply()
    dark.addEventListener('change', apply)
    return () => dark.removeEventListener('change', apply)
  }, [theme])
}
