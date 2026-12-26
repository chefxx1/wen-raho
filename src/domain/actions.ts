import type { AppState, Holding, InvestTx, Transaction } from '@/domain/types'

/** Pure changes to the whole state. Screens call these instead of editing the state themselves. */

/** Adds a transaction, or replaces the one with the same id. */
export const putTransaction = (state: AppState, tx: Transaction): AppState => ({
  ...state,
  transactions: state.transactions.some((t) => t.id === tx.id)
    ? state.transactions.map((t) => (t.id === tx.id ? tx : t))
    : [...state.transactions, tx],
})

export const removeTransaction = (state: AppState, id: string): AppState => ({
  ...state,
  transactions: state.transactions.filter((t) => t.id !== id),
})

/**
 * Saves a holding with the purchase that paid for it. A null purchase means it was owned already,
 * which removes any purchase recorded before and puts that cash back.
 */
export function putHolding(state: AppState, holding: Holding, purchase: InvestTx | null): AppState {
  const kept = state.transactions
    .filter((t) => !(t.type === 'invest' && t.side === 'buy' && t.holdingId === holding.id))
    .map((t) => (t.type === 'invest' && t.holdingId === holding.id ? { ...t, holdingName: holding.name } : t))
  return {
    ...state,
    transactions: purchase ? [...kept, purchase] : kept,
    holdings: state.holdings.some((h) => h.id === holding.id)
      ? state.holdings.map((h) => (h.id === holding.id ? holding : h))
      : [...state.holdings, holding],
  }
}

/** Deletes a holding with its purchase and sales, so the wallet returns to what it was without them. */
export const removeHolding = (state: AppState, id: string): AppState => ({
  ...state,
  holdings: state.holdings.filter((h) => h.id !== id),
  transactions: state.transactions.filter((t) => !(t.type === 'invest' && t.holdingId === id)),
})

/** Deletes a custom category. One that is in use is only hidden, so old transactions keep its name. */
export function removeCategory(state: AppState, id: string): AppState {
  const used = state.transactions.some((t) => (t.type === 'expense' || t.type === 'income') && t.category === id)
  const { [id]: _, ...categories } = state.budget.categories
  return {
    ...state,
    budget: { ...state.budget, categories },
    customCategories: used
      ? state.customCategories.map((c) => (c.id === id ? { ...c, archived: true } : c))
      : state.customCategories.filter((c) => c.id !== id),
  }
}
