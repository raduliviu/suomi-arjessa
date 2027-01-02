import { expect, step, tap, test } from './fixtures.ts'

test('a topic can be looked up from the menu, and practised', async ({ guest: page }) => {
  await page.goto('/today')
  const menu = page.getByRole('navigation', { name: 'Main' })
  await menu.getByRole('link', { name: 'Grammar' }).click()
  await expect(page.getByRole('heading', { name: 'At the café' })).toBeVisible()
  // The list already gives the short answer.
  const topic = page.getByRole('link', { name: /^After a number/ })
  await expect(topic).toContainText('kaksi kahvia')
  await topic.click()
  await expect(page.getByRole('heading', { level: 1, name: 'After a number' })).toBeVisible()
  await expect(page.getByText('kaksi teetä').first()).toBeVisible()
  await expect(page.getByText(/checked by a Finnish speaker/)).toBeVisible()
  await expect(menu.getByRole('link', { name: 'Grammar' })).toHaveAttribute('aria-current')
  await page.getByRole('link', { name: 'Practise this' }).click()
  await expect(page.getByRole('heading', { name: 'One coffee, two coffees' })).toBeVisible()
})

test('a chapter leads to its grammar', async ({ guest: page }) => {
  await page.goto('/chapters/cafe')
  await page.getByRole('link', { name: 'Long and short sounds' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Long and short sounds' })).toBeVisible()
  await expect(page.getByText('tuuli', { exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Practise this' })).toHaveCount(0)
  await page.getByRole('main').getByRole('link', { name: 'At the café' }).click()
  await expect(page.getByRole('heading', { name: 'Kahvilassa' })).toBeVisible()
})

test('the lesson and the cheat sheet show the same rules', async ({ guest: page }) => {
  const rules = page.getByRole('list', { name: 'Rules' })
  await page.goto('/grammar/partitive')
  const sheet = await rules.textContent()
  await page.goto('/chapters/cafe')
  await step(page, /^One coffee/)
  await tap(page, 'The word gets a new ending')
  await expect(rules).toHaveText(sheet!)
})
