import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'

const dialog = (page: Page) => page.getByRole('dialog')

/** Waits until the sheet has stopped moving and returns its top edge. */
async function restingTop(page: Page): Promise<number> {
  let top = Number.NaN
  await expect
    .poll(async () => {
      const before = top
      top = (await dialog(page).boundingBox())?.y ?? Number.NaN
      return top === before
    })
    .toBe(true)
  return top
}

/** Moves a finger down the screen, in steps of about one frame. */
async function pull(page: Page, from: { x: number; y: number }, by: number, steps: number, rest = 0) {
  const touch = await page.context().newCDPSession(page)
  const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', y?: number) =>
    touch.send('Input.dispatchTouchEvent', { type, touchPoints: y === undefined ? [] : [{ x: from.x, y }] })
  await send('touchStart', from.y)
  for (let i = 1; i <= steps; i++) {
    await send('touchMove', from.y + (by * i) / steps)
    await page.waitForTimeout(16)
  }
  await page.waitForTimeout(rest)
  await send('touchEnd')
}

test('a sheet springs back from a small pull and leaves with a flick', async ({ app, page }) => {
  await app.button('Settings').click()
  const top = await restingTop(page)
  await pull(page, { x: 195, y: top + 20 }, 120, 12, 150)
  expect(await restingTop(page)).toBeCloseTo(top, 0)
  await pull(page, { x: 195, y: top + 20 }, 160, 4)
  await expect(dialog(page)).toHaveCount(0)
})

test('a sheet can be pulled down by its content once that is at the top', async ({ app, page }) => {
  await app.button('Settings').click()
  const top = await restingTop(page)
  await pull(page, { x: 195, y: top + 300 }, -250, 10)
  const content = page.locator('.sheet-body')
  await expect.poll(() => content.evaluate((el) => el.scrollTop)).toBeGreaterThan(50)
  expect(await restingTop(page)).toBe(top)
  // Again and again, because the content may still be gliding.
  await expect
    .poll(() => content.evaluate((el) => (el.scrollTop ? el.scrollTo(0, 0) : 'at the top')))
    .toBe('at the top')
  await pull(page, { x: 195, y: top + 200 }, 200, 5)
  await expect(dialog(page)).toHaveCount(0)
})

test('asks before throwing away something typed', async ({ app, page }) => {
  await app.button('Expense').click()
  await app.field('Paid, USD').fill('20')
  const top = await restingTop(page)
  await pull(page, { x: 195, y: top + 20 }, 300, 6)
  await app.button('Keep editing').click()
  await expect(app.field('Paid, USD')).toHaveValue('20')
  await page.keyboard.press('Escape')
  await app.button('Discard').click()
  await expect(dialog(page)).toHaveCount(0)
})

test('going back closes what is on top before it leaves', async ({ app, page }) => {
  await app.goTo('Insights')
  await app.button('Settings').click()
  await app.button('Categories').click()
  await expect(dialog(page)).toHaveCount(2)
  await page.goBack()
  await expect(dialog(page)).toHaveCount(1)
  await page.goBack()
  await expect(dialog(page)).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Insights' })).toBeVisible()
  await page.goBack()
  await expect(app.wallet()).toBeVisible()
})

test('going back asks before it loses something typed', async ({ app, page }) => {
  await app.button('Expense').click()
  await app.field('Paid, USD').fill('20')
  await page.goBack()
  await app.button('Keep editing').click()
  await page.goBack()
  await app.button('Discard').click()
  await expect(dialog(page)).toHaveCount(0)
  await expect(app.wallet()).toBeVisible()
})
