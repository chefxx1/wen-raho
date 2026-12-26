import type { ComponentType } from 'react'
import { useApp } from '@/app/AppContext'
import { ConfirmSheet } from '@/app/ConfirmSheet'
import type { SheetName, SheetProps } from '@/app/navigation'
import { BudgetSheet } from '@/features/budgets/BudgetSheet'
import { AdjustmentForm } from '@/features/cash/AdjustmentForm'
import { CashForm } from '@/features/cash/CashForm'
import { CategoriesSheet } from '@/features/categories/CategoriesSheet'
import { CategoryForm } from '@/features/categories/CategoryForm'
import { HoldingDetail } from '@/features/investments/HoldingDetail'
import { HoldingForm } from '@/features/investments/HoldingForm'
import { SellForm } from '@/features/investments/SellForm'
import { SettingsSheet } from '@/features/settings/SettingsSheet'
import { ExchangeForm } from '@/features/transactions/ExchangeForm'
import { ExpenseForm } from '@/features/transactions/ExpenseForm'
import { IncomeForm } from '@/features/transactions/IncomeForm'

type Sheets = { [N in SheetName]: ComponentType<SheetProps[N] & { onClosed: () => void }> }

const SHEETS: Sheets = {
  confirm: ConfirmSheet,
  categories: CategoriesSheet,
  category: CategoryForm,
  expense: ExpenseForm,
  income: IncomeForm,
  exchange: ExchangeForm,
  cash: CashForm,
  adjustment: AdjustmentForm,
  holding: HoldingForm,
  holdingDetail: HoldingDetail,
  sell: SellForm,
  budget: BudgetSheet,
  settings: SettingsSheet,
}

/** Open sheets, stacked in the order they were opened. */
export function OpenSheets() {
  const { sheets, dismiss } = useApp()
  return sheets.map(({ key, request }) => {
    const { name, ...props } = request
    // Each name is paired with its own props by the types above, which TypeScript cannot follow through a lookup.
    const View = SHEETS[name] as ComponentType<object & { onClosed: () => void }>
    return <View key={key} {...props} onClosed={() => dismiss(key)} />
  })
}
