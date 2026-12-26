import { expect, test } from './fixtures'

test('tabs stay as they were left', async ({ app, page }) => {
  await app.startWith('500', '0')
  for (const note of ['Bliss', 'Spinneys', 'Medco']) await app.spend({ usd: '10' }, {}, note)
  await app.goTo('History')
  await page.getByPlaceholder('Search').fill('medco')
  await expect(page.locator('.tx:visible')).toHaveCount(1)
  await app.goTo('Home')
  await page.setViewportSize({ width: 390, height: 500 })
  await page.evaluate(() => scrollTo(0, 200))
  await app.goTo('History')
  await expect(page.getByPlaceholder('Search')).toHaveValue('medco')
  await app.goTo('Home')
  expect(await page.evaluate(() => scrollY)).toBe(200)
  await app.goTo('Home')
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0)
})
