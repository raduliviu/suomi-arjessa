import { expect, test } from './fixtures.ts'

test('no sideways scroll at 360 px', async ({ learner: page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await expect(page.getByRole('heading', { name: 'Kahvilassa' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})

test('dark mode renders without errors', async ({ learner: page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Kahvilassa' })).toBeVisible()
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(11, 20, 51)')
})

test('the main button fills its column and is not underlined', async ({ guest: page }) => {
  for (const address of ['/', '/today']) {
    await page.goto(address)
    const button = page.getByRole('main').getByRole('link', { name: /^(Try the café|Start)$/ })
    const [box, column] = [(await button.boundingBox())!, (await button.locator('..').boundingBox())!]
    expect(box.width, address).toBeGreaterThan(column.width - 50)
    expect(box.height, address).toBeGreaterThanOrEqual(48)
    await expect(button).toHaveCSS('text-decoration-line', 'none')
  }
})
