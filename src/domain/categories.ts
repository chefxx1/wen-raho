import type { AppState, Category } from '@/domain/types'

const expense = (id: string, name: string, icon: string): Category => ({ id, name, icon, kind: 'expense' })
const income = (id: string, name: string, icon: string): Category => ({ id, name, icon, kind: 'income' })

export const FEES_CATEGORY = 'fees'

export const BUILT_IN: Category[] = [
  expense('groceries', 'Groceries', 'basket'),
  expense('restaurants', 'Restaurants', 'fork'),
  expense('coffee', 'Coffee', 'coffee'),
  expense('transport', 'Transportation', 'bus'),
  expense('fuel', 'Fuel', 'fuel'),
  expense('generator', 'Generator', 'plug'),
  expense('electricity', 'Electricity', 'bolt'),
  expense('internet', 'Internet', 'wifi'),
  expense('mobile', 'Mobile recharge', 'phone'),
  expense('water', 'Water', 'water'),
  expense('rent', 'Rent', 'home'),
  expense('university', 'University', 'school'),
  expense('shopping', 'Shopping', 'bag'),
  expense('healthcare', 'Healthcare', 'health'),
  expense('gym', 'Gym', 'gym'),
  expense('entertainment', 'Entertainment', 'film'),
  expense('gifts', 'Gifts', 'gift'),
  expense('travel', 'Travel', 'plane'),
  expense(FEES_CATEGORY, 'Exchange fees', 'percent'),
  expense('other', 'Other', 'dots'),
  income('salary', 'Salary', 'briefcase'),
  income('allowance', 'Allowance', 'wallet'),
  income('freelance', 'Freelance', 'laptop'),
  income('business', 'Business', 'store'),
  income('gift-in', 'Gift', 'gift'),
  income('other-in', 'Other income', 'dots'),
]

export const allCategories = (state: AppState): Category[] => [...BUILT_IN, ...state.customCategories]

export function categoryOf(state: AppState, id: string): Category {
  return allCategories(state).find((c) => c.id === id) ?? { id, name: 'Uncategorised', icon: 'dots', kind: 'expense' }
}

/** Choices for a form, most used first and otherwise in the built-in order. */
export function pickable(state: AppState, kind: Category['kind']): Category[] {
  const uses = new Map<string, number>()
  for (const tx of state.transactions) {
    if (tx.type === 'expense' || tx.type === 'income') uses.set(tx.category, (uses.get(tx.category) ?? 0) + 1)
  }
  return allCategories(state)
    .filter((c) => c.kind === kind && !c.archived && c.id !== FEES_CATEGORY)
    .map((category, index) => ({ category, index, count: uses.get(category.id) ?? 0 }))
    .sort((a, b) => b.count - a.count || a.index - b.index)
    .map((x) => x.category)
}
