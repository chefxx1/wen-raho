import { test as base, expect, type Page } from '@playwright/test'

/** Fixed prices, so no test depends on a real service or on today's market. */
async function mockPrices(page: Page) {
  await page.context().route(/api\.gold-api\.com|api\.coingecko\.com|finnhub\.io/, (route) => {
    const url = route.request().url()
    const reply = (body: unknown, status = 200) =>
      route.fulfill({ status, headers: { 'access-control-allow-origin': '*' }, json: body })
    if (url.includes('/price/')) return reply({ currency: 'USD', price: 4000, updatedAt: new Date().toISOString() })
    if (url.includes('/simple/price'))
      return reply({ bitcoin: { usd: 50_000, last_updated_at: Math.floor(Date.now() / 1000) - 7200 } })
    if (url.includes('/search')) return reply({ coins: [{ id: 'bitcoin', symbol: 'btc', name: 'Bitcoin' }] })
    return reply({}, 429)
  })
}

export class App {
  constructor(readonly page: Page) {}

  button = (name: string | RegExp) => this.page.getByRole('button', { name, exact: typeof name === 'string' })
  field = (name: string) => this.page.getByLabel(name, { exact: true })
  wallet = () => this.page.getByRole('region', { name: 'Wallet' })
  total = () => this.page.locator('.total:visible')

  goTo = (tab: string) => this.page.getByRole('navigation').getByRole('button', { name: tab }).click()

  /** Presses the save button and waits for the sheet to close. */
  async save(name: string) {
    await this.button(name).click()
    await expect(this.page.getByRole('dialog')).toHaveCount(0)
  }

  async startWith(usd: string, lbp: string) {
    await this.button(/^Dollars/).click()
    await this.field('Cash, USD').fill(usd)
    await this.field('Cash, LBP').fill(lbp)
    await this.save('Save')
  }

  async spend(paid: { usd?: string; lbp?: string }, change: { usd?: string; lbp?: string } = {}, note = 'Spinneys') {
    await this.button('Expense').click()
    if (paid.usd) await this.field('Paid, USD').fill(paid.usd)
    if (paid.lbp) await this.field('Paid, LBP').fill(paid.lbp)
    if (change.usd || change.lbp) await this.button('Add change received').click()
    if (change.usd) await this.field('Change, USD').fill(change.usd)
    if (change.lbp) await this.field('Change, LBP').fill(change.lbp)
    await this.button('Groceries').click()
    await this.field('Description').fill(note)
    await this.save('Save expense')
  }
}

/** Opens the app with empty storage, and fails the test on any uncaught error. */
export const test = base.extend<{ app: App }>({
  app: async ({ page }, use) => {
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    await mockPrices(page)
    await page.goto('/')
    await use(new App(page))
    expect(errors).toEqual([])
  },
})

export { expect }
