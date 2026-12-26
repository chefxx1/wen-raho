import { expect, test } from './fixtures'

for (const width of [320, 390, 1280]) {
  test(`fits a ${width}px screen`, async ({ app, page }) => {
    await app.startWith('9999999', '99999999999')
    await app.spend({ usd: '1234567.89', lbp: '98765432100' }, {}, 'Bartholomew-Fitzgerald-Holdings-Supermarket')
    await page.setViewportSize({ width, height: 800 })
    for (const tab of ['Home', 'History', 'Invest', 'Insights', 'Convert']) {
      await app.goTo(tab)
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), tab).toBeLessThanOrEqual(0)
    }
  })
}
