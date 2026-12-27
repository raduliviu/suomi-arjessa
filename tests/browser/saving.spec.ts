import { expect, firstPhrases, otherPhrases, PASSCODE, say, step, tap, test } from './fixtures.ts'

test('a wrong passcode is refused', async ({ page }) => {
  await page.goto('/sign-in?returnTo=/chapters/cafe')
  await page.getByLabel('Your passcode').fill('wrong')
  await tap(page, 'Open')
  await expect(page.getByRole('alert')).toBeVisible()
  await page.getByLabel('Your passcode').fill(PASSCODE)
  await tap(page, 'Open')
  await expect(page.getByRole('heading', { name: 'Kahvilassa' })).toBeVisible()
})

test('phrases resume after a reload', async ({ learner: page }) => {
  await step(page, /^Phrases/)
  const saved = page.waitForResponse((r) => r.url().includes('phrases') && r.request().postDataJSON().position === 8)
  await firstPhrases(page)
  await saved
  await page.goto('/chapters/cafe')
  await expect(page.getByText('Continue at 9 of 32')).toBeVisible()
  await step(page, /^Phrases/)
  await otherPhrases(page)
})

test('a dropped connection is reported, then recovers', async ({ learner: page }) => {
  await step(page, /^Order from the barista/)
  await say(page, 'Yksi kahvi ja yksi pulla, kiitos')
  await say(page, 'ei muuta')
  await page.context().setOffline(true)
  await say(page, 'kortilla')
  await expect(page.getByText('You got exactly what you wanted.')).toBeVisible()
  await expect(page.getByText('Not saved yet')).toBeVisible()
  await page.context().setOffline(false)
  await expect(page.getByText('Not saved yet')).toBeHidden({ timeout: 10_000 })
  await page.goto('/chapters/cafe')
  await expect(page.getByRole('link', { name: /^Order from the barista.*Done/ })).toBeVisible()
})
