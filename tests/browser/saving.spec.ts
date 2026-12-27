import { expect, firstPhrases, otherPhrases, say, step, tap, test } from './fixtures.ts'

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

test('when a session ends, the sign-in page says why, and what waits is still shown as unsaved', async ({
  learner: page,
  site,
}) => {
  await step(page, /^Phrases/)
  await page.context().clearCookies()
  await tap(page, 'Next')
  const why = page.getByText("You've been signed out. Sign in again to save your latest answers.")
  await expect(why).toBeVisible()
  await page.route('**/api/chapters/**', (r) => r.abort())
  await site.signIn(page)
  await expect(page.getByRole('heading', { name: 'Ordering one thing' })).toBeVisible()
  // Sooner than the next try, which would bring the notice back by itself.
  await expect(page.getByText('Not saved yet')).toBeVisible({ timeout: 1500 })
  await page.unroute('**/api/chapters/**')
  await expect(page.getByText('Not saved yet')).toBeHidden({ timeout: 10_000 })
})

test('a retry after the session ended does not lose the way back to the lesson', async ({ learner: page, site }) => {
  await step(page, /^Phrases/)
  await page.route('**/api/chapters/**', (r) => r.fulfill({ status: 503 }), { times: 1 })
  await tap(page, 'Next')
  await expect(page.getByText('Not saved yet')).toBeVisible()
  await page.context().clearCookies()
  await tap(page, 'Next')
  await expect(page.getByText("You've been signed out.")).toBeVisible()
  // The first answer would have been tried again after 4 seconds.
  await page.waitForTimeout(4500)
  expect(new URL(page.url()).searchParams.get('returnTo')).toBe('/chapters/cafe/phrases')
  await site.signIn(page)
  await expect(page.getByText('3 of 32')).toBeVisible()
})

test('an ordinary sign-in says nothing about being signed out', async ({ guest: page }) => {
  await page.goto('/sign-in')
  await expect(page.getByLabel('Your email')).toBeVisible()
  await expect(page.getByText("You've been signed out")).toHaveCount(0)
})

test('a save the server refuses is reported', async ({ learner: page }) => {
  await page.route('**/api/chapters/**', (r) => r.fulfill({ status: 403 }))
  await page.goto('/chapters/cafe/mission')
  await tap(page, 'I did it')
  const notice = page.getByText("Something couldn't be saved. Reload the page to see what was.")
  await expect(notice).toBeVisible()
  await page.unroute('**/api/chapters/**')
  await page.reload()
  await expect(page.getByRole('button', { name: 'I did it' })).toBeVisible()
  await expect(notice).toHaveCount(0)
})
