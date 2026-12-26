import { readFile } from 'node:fs/promises'
import { expect, test } from './fixtures'

test('keeps data after a reload, also offline', async ({ app, page, context }) => {
  await app.startWith('500', '1000000')
  await app.spend({ usd: '20' })
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.reload()
  await expect(app.wallet()).toContainText('$480.00')
  await context.setOffline(true)
  await page.reload()
  await expect(app.wallet()).toContainText('$480.00')
})

test('backs up, resets and restores', async ({ app, page }, info) => {
  await app.startWith('500', '1000000')
  await app.spend({ usd: '20' })
  await app.button('Settings').click()
  const download = page.waitForEvent('download')
  await app.button('Back up everything').click()
  const file = info.outputPath('backup.json')
  await (await download).saveAs(file)

  await app.button('Reset all data').click()
  await app.button('Delete everything').click()
  await expect(page.getByRole('dialog')).toHaveCount(1)
  await expect(page.locator('.wallet:visible')).toContainText('$0.00')

  const input = page.locator('input[type=file]')
  await input.setInputFiles({ name: 'other.json', mimeType: 'application/json', buffer: Buffer.from('{"a":1}') })
  await expect(page.getByRole('alert')).toContainText('not a Wen Raho? backup')
  await input.setInputFiles(file)
  await app.button('Replace my data').click()
  await expect(page.locator('.wallet:visible')).toContainText('$480.00')
})

test('changing the default rate leaves past spending alone', async ({ app, page }) => {
  await app.spend({ lbp: '895000' })
  await app.button('Settings').click()
  await app.field('Default exchange rate, LBP for 1 USD').fill('100000')
  await app.save('Done')
  await app.goTo('Insights')
  await expect(page.locator('.figures:visible')).toContainText('Spent$10.00')
})

test('searches, filters and exports the history', async ({ app, page }) => {
  await app.spend({ usd: '5' }, {}, 'Bread')
  await app.spend({ lbp: '900000' }, {}, 'Fuel')
  await app.goTo('History')
  await app.field('Search transactions').fill('bread')
  await expect(page.locator('.tx:visible')).toHaveCount(1)
  await app.field('Search transactions').fill('')
  await app.button('Filters').click()
  await page.getByRole('radiogroup', { name: 'Currency' }).getByText('LBP').click()
  await app.save('Show results')
  await expect(page.locator('.tx:visible')).toHaveCount(1)
  const download = page.waitForEvent('download')
  await app.button(/Export these 1/).click()
  const csv = await readFile(await (await download).path(), 'utf8')
  expect(csv.trim().split('\r\n')).toHaveLength(2)
  expect(csv).toContain('Fuel')
})
