import type { ComponentType } from 'react'
import { useApp } from '@/app/AppContext'
import type { TabId } from '@/app/navigation'
import { ConvertScreen } from '@/features/convert/ConvertScreen'
import { HistoryScreen } from '@/features/history/HistoryScreen'
import { HomeScreen } from '@/features/home/HomeScreen'
import { InsightsScreen } from '@/features/insights/InsightsScreen'
import { InvestScreen } from '@/features/investments/InvestScreen'
import { Icon } from '@/ui/Icon'
import { prefersReducedMotion } from '@/ui/motion'

/** Shown in this order. */
export const TABS: { id: TabId; label: string; icon: string; Screen: ComponentType }[] = [
  { id: 'home', label: 'Home', icon: 'wallet', Screen: HomeScreen },
  { id: 'history', label: 'History', icon: 'clock', Screen: HistoryScreen },
  { id: 'invest', label: 'Invest', icon: 'invest', Screen: InvestScreen },
  { id: 'insights', label: 'Insights', icon: 'bars', Screen: InsightsScreen },
  { id: 'convert', label: 'Convert', icon: 'swap', Screen: ConvertScreen },
]

const scrollToTop = () => scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })

export function TabBar() {
  const { tab, navigate } = useApp()
  return (
    <nav className="tabs" aria-label="Main">
      {TABS.map((t) => (
        <button
          key={t.id}
          type="button"
          aria-current={t.id === tab ? 'page' : undefined}
          onClick={() => (t.id === tab ? scrollToTop() : navigate(t.id))}
        >
          <Icon name={t.icon} size={23} />
          {t.label}
        </button>
      ))}
    </nav>
  )
}
