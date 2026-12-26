import { expect, test } from './fixtures'

test('starts empty', async ({ app, page }) => {
  await expect(app.total()).toContainText('0.00')
  await expect(page.getByText('Start with the cash you have')).toBeVisible()
})

test('records $20 paid with 447,500 LBP change as a $15 expense', async ({ app, page }) => {
  await app.startWith('500', '2000000')
  await app.spend({ usd: '20' }, { lbp: '447500' })
  await expect(app.wallet()).toContainText('$480.00')
  await expect(app.wallet()).toContainText('2,447,500')
  await expect(page.getByRole('button', { name: /Spinneys/ })).toContainText('\u2212$15.00')
})

test('edits, deletes and restores an expense', async ({ app }) => {
  await app.startWith('500', '0')
  await app.spend({ usd: '20' })
  await app.button(/Spinneys/).click()
  await app.field('Paid, USD').fill('10')
  await app.save('Save expense')
  await expect(app.wallet()).toContainText('$490.00')

  await app.button(/Spinneys/).click()
  await app.save('Delete expense')
  await expect(app.wallet()).toContainText('$500.00')
  await app.button('Undo').click()
  await expect(app.wallet()).toContainText('$490.00')
})

test('a double tap saves once', async ({ app, page }) => {
  await app.button('Expense').click()
  await app.field('Paid, USD').fill('5')
  await app.button('Groceries').click()
  await app.button('Save expense').evaluate((button: HTMLButtonElement) => {
    button.click()
    button.click()
    setTimeout(() => button.click(), 50)
  })
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.locator('.tx:visible')).toHaveCount(1)
})

test('explains what is missing before saving', async ({ app, page }) => {
  await app.button('Expense').click()
  await app.button('Save expense').click()
  await expect(page.getByRole('alert')).toHaveText('Enter what you paid.')
  await app.field('Paid, USD').fill('5')
  await app.button('Save expense').click()
  await expect(page.getByRole('alert')).toHaveText('Pick a category.')
  await app.button('Groceries').click()
  await app.field('Date').fill('2090-01-01')
  await app.button('Save expense').click()
  await expect(page.getByRole('alert')).toHaveText('The date cannot be in the future.')
  await app.button('Cancel').click()
  await expect(app.wallet()).toBeVisible()
})

test('reads typed separators the way people use them', async ({ app }) => {
  await app.button('Expense').click()
  const usd = app.field('Paid, USD')
  await usd.pressSequentially('1,200.50')
  await expect(usd).toHaveValue('1,200.50')
  await usd.fill('')
  await usd.pressSequentially('12,5')
  await expect(usd).toHaveValue('12.5')
  const lbp = app.field('Paid, LBP')
  await lbp.pressSequentially('450')
  await app.button('Paid: add three zeros').click()
  await expect(lbp).toHaveValue('450,000')
})

test('exchanges cash and counts only the fee as spending', async ({ app, page }) => {
  await app.startWith('500', '0')
  await app.button('Exchange').click()
  await app.field('You give, USD').fill('100')
  await expect(app.field('You get, LBP')).toHaveValue('8,950,000')
  await app.field('You get, LBP').fill('8900000')
  await expect(app.field('Exchange rate, LBP for 1 USD')).toHaveValue('89,000')
  await app.button('Add a fee').click()
  await app.field('Fee, USD').fill('1')
  await app.save('Save exchange')
  await expect(app.wallet()).toContainText('$399.00')
  await expect(app.wallet()).toContainText('8,900,000')
  await app.goTo('Insights')
  await expect(page.locator('.figures:visible')).toContainText('$1.00')
  await expect(page.locator('.figures:visible')).toContainText('Income$0.00')
})
