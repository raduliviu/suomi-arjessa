import { answer, expect, firstPhrases, right, step, test } from './fixtures.ts'

test('a missed word is due on another device', async ({ learner: page, browser, site }) => {
  await step(page, /^Phrases/)
  await firstPhrases(page)
  await page.waitForLoadState('networkidle')
  const other = await browser.newContext({
    baseURL: site.url,
    viewport: { width: 1200, height: 800 },
    storageState: await page.context().storageState(),
  })
  const laptop = await other.newPage()
  // The missed word is due once its short wait is over.
  await laptop.clock.install({ time: Date.now() + 5 * 60_000 })
  await laptop.goto('/')
  await laptop.getByRole('button', { name: /^Review/ }).click()
  await expect(laptop.getByRole('heading', { name: 'sweet bun' })).toBeVisible()
  await answer(laptop, 'pulla')
  await right(laptop)
  await other.close()
})
